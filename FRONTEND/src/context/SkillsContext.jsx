import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config/api';

// Create a context for skills and learning platform state
export const SkillsContext = createContext();

export const SkillsProvider = ({ children }) => {
  const [interestedSkills, setInterestedSkills] = useState([]);
  const [recommendationLevel, setRecommendationLevel] = useState("");
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [profileData, setProfileData] = useState({
    name: 'Learner',
    email: 'student@skillforge.io',
    location: 'Remote',
    skills: ['JavaScript', 'Problem Solving']
  });

  // Assessment results state
  const [assessmentResults, setAssessmentResults] = useState(null);

  // Completed topics across learning roadmaps: key is `${courseId}_${topicId}` -> boolean
  const [completedTopics, setCompletedTopics] = useState({});

  // Enrolled courses state
  const [enrolledCourses, setEnrolledCourses] = useState([]);

  // Active course selected for roadmap viewing
  const [activeCourseId, setActiveCourseId] = useState('web-dev-fullstack');

  // Pending course when unauthenticated user clicks Enroll Now before signing up / logging in
  const [pendingCourse, setPendingCourse] = useState(() => {
    try {
      const saved = sessionStorage.getItem('pendingCourse');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Load state from localStorage on component mount
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const storedProfile = localStorage.getItem('userProfile');
    const storedAssessment = localStorage.getItem('assessmentResults');
    const storedCompletedTopics = localStorage.getItem('completedTopics');
    const storedEnrolled = localStorage.getItem('enrolledCourses');
    const storedActiveCourse = localStorage.getItem('activeCourseId');
    
    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
        setIsAuthenticated(true);
        
        if (storedProfile) {
          setProfileData(JSON.parse(storedProfile));
        } else if (parsedUser) {
          setProfileData({
            name: parsedUser.name || 'Learner',
            email: parsedUser.email || 'student@skillforge.io',
            location: parsedUser.location || 'Remote',
            skills: parsedUser.skills || ['JavaScript']
          });
        }
      } catch (error) {
        console.error('Error parsing user from localStorage:', error);
      }
    }

    if (storedAssessment) {
      try {
        setAssessmentResults(JSON.parse(storedAssessment));
      } catch (e) {
        console.error('Error loading assessment results:', e);
      }
    }

    if (storedCompletedTopics) {
      try {
        setCompletedTopics(JSON.parse(storedCompletedTopics));
      } catch (e) {
        console.error('Error loading completed topics:', e);
      }
    }

    if (storedEnrolled) {
      try {
        setEnrolledCourses(JSON.parse(storedEnrolled));
      } catch (e) {
        console.error('Error loading enrolled courses:', e);
      }
    }

    if (storedActiveCourse) {
      setActiveCourseId(storedActiveCourse);
    }

    // Check server session if localStorage does not have a user
    if (!storedUser) {
      axios
        .get(`${API_BASE_URL}/api/me`, { withCredentials: true })
        .then((res) => {
          if (res.data?.user) {
            setUser(res.data.user);
            setIsAuthenticated(true);
            const prof = {
              name: res.data.user.name || 'Learner',
              email: res.data.user.email || '',
              location: res.data.user.location || 'Remote',
              skills: res.data.user.skills || ['JavaScript'],
            };
            setProfileData(prof);
            localStorage.setItem('user', JSON.stringify(res.data.user));
            localStorage.setItem('userProfile', JSON.stringify(prof));
          }
        })
        .catch(() => {
          // Not authenticated on server — expected for guests
        });
    }
  }, []);

  const saveAssessmentResult = (results) => {
    setAssessmentResults(results);
    localStorage.setItem('assessmentResults', JSON.stringify(results));

    if (results.recommendedCourseId) {
      setActiveCourseId(results.recommendedCourseId);
      localStorage.setItem('activeCourseId', results.recommendedCourseId);
    }

    if (results.interestedSkills && results.interestedSkills.length > 0) {
      setInterestedSkills(results.interestedSkills);
    }
  };

  const toggleTopicCompletion = (courseId, topicId) => {
    const key = `${courseId}_${topicId}`;
    const updated = {
      ...completedTopics,
      [key]: !completedTopics[key]
    };
    setCompletedTopics(updated);
    localStorage.setItem('completedTopics', JSON.stringify(updated));
  };

  const isTopicCompleted = (courseId, topicId) => {
    return !!completedTopics[`${courseId}_${topicId}`];
  };

  const enrollInCourse = (course) => {
    if (!course) return;
    const courseId = course.id || activeCourseId;
    const exists = enrolledCourses.some(c => c.id === courseId);
    if (!exists) {
      const updated = [...enrolledCourses, { ...course, id: courseId }];
      setEnrolledCourses(updated);
      localStorage.setItem('enrolledCourses', JSON.stringify(updated));
    }
    setActiveCourseId(courseId);
    localStorage.setItem('activeCourseId', courseId);
  };

  const setPendingEnrollment = (course) => {
    setPendingCourse(course || null);
    if (course) {
      sessionStorage.setItem('pendingCourse', JSON.stringify(course));
    } else {
      sessionStorage.removeItem('pendingCourse');
    }
  };

  const clearPendingEnrollment = () => {
    setPendingCourse(null);
    sessionStorage.removeItem('pendingCourse');
  };

  const completePendingEnrollment = (courseOverride = null) => {
    const targetCourse = courseOverride || pendingCourse;
    clearPendingEnrollment();
    if (targetCourse) {
      enrollInCourse(targetCourse);
      return '/course-summary';
    }
    return '/courses';
  };

  const login = (userData) => {
    setUser(userData);
    setIsAuthenticated(true);
    const newProf = {
      name: userData.name || 'Learner',
      email: userData.email || '',
      location: userData.location || '',
      skills: userData.skills || []
    };
    setProfileData(newProf);
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('userProfile', JSON.stringify(newProf));
  };

  const updateProfile = (newProfileData) => {
    setProfileData(newProfileData);
    localStorage.setItem('userProfile', JSON.stringify(newProfileData));
  };

  const logout = () => {
    setUser(null);
    setIsAuthenticated(false);
    clearPendingEnrollment();
    localStorage.removeItem('user');
    localStorage.removeItem('userProfile');
    // Also destroy the server session
    axios.post(`${API_BASE_URL}/api/logout`, {}, { withCredentials: true }).catch(() => {});
  };

  return (
    <SkillsContext.Provider 
      value={{ 
        interestedSkills, 
        setInterestedSkills,
        recommendationLevel,
        setRecommendationLevel,
        user,
        setUser,
        isAuthenticated,
        setIsAuthenticated,
        login,
        logout,
        profileData,
        setProfileData,
        updateProfile,
        assessmentResults,
        saveAssessmentResult,
        completedTopics,
        toggleTopicCompletion,
        isTopicCompleted,
        enrolledCourses,
        enrollInCourse,
        activeCourseId,
        setActiveCourseId,
        pendingCourse,
        setPendingEnrollment,
        clearPendingEnrollment,
        completePendingEnrollment
      }}
    >
      {children}
    </SkillsContext.Provider>
  );
};

