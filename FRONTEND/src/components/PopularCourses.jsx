import React, { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import reactForBeginnersImg from '../assets/react_for_beginners.jpg';
import MachineLearing from '../assets/Machine_Learning.jpg';
import PythonDataScience from '../assets/PythonDataScience1.jpeg';
import JavascriptAdvanced from '../assets/javascript_advanced.jpeg';
import { FaStar, FaStarHalfAlt } from 'react-icons/fa';
import { SkillsContext } from '../context/SkillsContext';
import { ALL_COURSES } from '../data/courseData';

const PopularCourses = () => {
  const navigate = useNavigate();
  const { isAuthenticated, enrollInCourse, setPendingEnrollment } = useContext(SkillsContext);

  const courses = [
    {
      courseId: 'web-dev-fullstack',
      title: 'React for Beginners',
      instructor: 'Jane Doe',
      description: 'Learn the basics of React and build interactive web apps.',
      rating: 4.5,
      enrollments: '1200',
      duration: '6 hours',
      price: "₹Free",
      imageUrl: reactForBeginnersImg,
      label: 'Best Seller',
      labelStyle: { backgroundColor: 'green' }
    },
    {
      courseId: 'data-science-python',
      title: 'Python Data Science',
      instructor: 'John Smith',
      description: 'Master data analysis with Python and its libraries.',
      rating: 4.8,
      enrollments: '1500',
      duration: '8 hours',
      price: "₹Free",
      imageUrl: PythonDataScience,
      label: 'New Release',
      labelStyle: { backgroundColor: 'red' }
    },
    {
      courseId: 'web-dev-fullstack',
      title: 'Advanced JavaScript',
      instructor: 'Alice Johnson',
      description: 'Dive deeper into JavaScript and learn advanced concepts.',
      rating: 4.7,
      enrollments: '900',
      duration: '7 hours',
      price: "₹Free",
      imageUrl: JavascriptAdvanced,
    },
    {
      courseId: 'ai-ml-specialization',
      title: 'Machine Learning A-Z',
      instructor: 'Bob Lee',
      description: 'Learn machine learning from scratch with practical examples.',
      rating: 4.5,
      enrollments: '1800',
      duration: '10 hours',
      price: "₹Free",
      imageUrl: MachineLearing,
    },
  ];

  const handleEnrollClick = (course) => {
    const matchedCourse =
      ALL_COURSES.find((c) => c.id === course.courseId) || ALL_COURSES[0];

    if (!isAuthenticated) {
      setPendingEnrollment(matchedCourse);
      navigate('/signup', { state: { course: matchedCourse } });
      return;
    }

    enrollInCourse(matchedCourse);
    navigate('/course-summary');
  };

  // Function to render stars based on rating
  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.25;

    for (let i = 0; i < fullStars; i++) {
      stars.push(<FaStar key={i} className="text-warning" />);
    }

    if (hasHalfStar) {
      stars.push(<FaStarHalfAlt key={fullStars} className="text-warning" />);
    }

    while (stars.length < 5) {
      stars.push(<FaStar key={stars.length} className="text-muted" />);
    }

    return stars;
  };

  return (
    <div className="container " style={{ maxWidth: '1455px', marginTop: '145px', marginBottom: '65px' }}>
      <h2 className="text-center mb-5" style={{ fontSize: '2.5rem', marginBottom: '40px' }}>
        Explore Our Popular Courses
      </h2>
      <div className="row">
        {courses.map((course, index) => (
          <div className="col-md-3 mb-4" key={index}>
            <div className="card text-center shadow-sm border-light h-100" style={{ borderRadius: '10px', position: 'relative' }}>
              {course.label && (
                <div className="badge text-white" style={{ position: 'absolute', top: '10px', left: '10px', ...course.labelStyle }}>
                  {course.label}
                </div>
              )}
              <img
                src={course.imageUrl}
                alt={course.title}
                className="card-img-top"
                style={{ height: '200px', objectFit: 'cover', borderTopLeftRadius: '10px', borderTopRightRadius: '10px' }}
              />
              <div className="card-body d-flex flex-column justify-content-between">
                <div>
                  <h5 className="card-title" style={{ fontSize: '1.75rem', fontWeight: 'bold' }}>{course.title}</h5>
                  <h6 className="card-subtitle mb-2 text-muted" style={{ fontSize: '1.2rem' }}>{course.instructor}</h6>
                  <p className="card-text" style={{ fontSize: '1rem' }}>{course.description}</p>
                  <p style={{ fontSize: '1rem' }}>
                    <strong>Rating:</strong> {renderStars(course.rating)} <span>({course.rating})</span> | <strong>Enrollments:</strong> {course.enrollments}
                  </p>
                  <p style={{ fontSize: '1rem' }}>
                    <strong>Duration:</strong> {course.duration} | <strong>Price:</strong> {course.price}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleEnrollClick(course)}
                  className="btn btn-primary mt-2"
                >
                  Enroll Now
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PopularCourses;
