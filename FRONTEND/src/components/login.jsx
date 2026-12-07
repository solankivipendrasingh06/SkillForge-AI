import React, { useState, useContext, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { SkillsContext } from '../context/SkillsContext';
import { API_BASE_URL } from '../config/api';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const justSubmittedRef = useRef(false);

  const {
    login,
    isAuthenticated,
    pendingCourse,
    clearPendingEnrollment,
    completePendingEnrollment,
  } = useContext(SkillsContext);

  // Logged-in users should not remain on the login page
  useEffect(() => {
    if (isAuthenticated && !justSubmittedRef.current) {
      const target = pendingCourse || location.state?.course ? '/course-summary' : '/courses';
      navigate(target, { replace: true });
    }
  }, [isAuthenticated, navigate, pendingCourse, location.state]);

  const handleGoBack = () => {
    clearPendingEnrollment();
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const handleGoHome = () => {
    clearPendingEnrollment();
    navigate('/');
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${API_BASE_URL}/api/login`, formData, {
        withCredentials: true,
      });

      if (response.data.user) {
        justSubmittedRef.current = true;
        const redirectPath = completePendingEnrollment(location.state?.course || null);
        login(response.data.user); // Update context & localStorage
        navigate(redirectPath, { replace: true });
      } else {
        alert('Unexpected response from server. Please try again.');
      }
    } catch (error) {
      console.error('Login error:', error);
      if (!error.response) {
        alert('Cannot connect to server. Please make sure the backend is running on port 3001.');
      } else if (error.response.status === 400) {
        const msg = error.response.data?.msg || 'Invalid credentials';
        if (msg === 'User not found') {
          alert('No account found with this email. Redirecting to registration.');
          navigate('/signup', { state: location.state });
        } else {
          alert(msg);
        }
      } else {
        alert('An unexpected error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const targetCourse = pendingCourse || location.state?.course;

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.topActions}>
          <button
            type="button"
            onClick={handleGoBack}
            style={styles.backButton}
            title="Go back to previous page"
          >
            ← Back
          </button>
          <button
            type="button"
            onClick={handleGoHome}
            style={styles.homeButton}
            title="Return to Home Page"
          >
            Go to Home
          </button>
        </div>

        <h1 style={styles.title}>Welcome Back!</h1>
        {targetCourse && (
          <p style={styles.enrollNotice}>
            Log in to continue enrolling in <strong>{targetCourse.title}</strong>
          </p>
        )}

        <form style={styles.form} onSubmit={handleSubmit}>
          <input
            type="email"
            name="email"
            placeholder="Email"
            style={styles.input}
            value={formData.email}
            onChange={handleChange}
            required
          />
          <input
            type="password"
            name="password"
            placeholder="Password"
            style={styles.input}
            value={formData.password}
            onChange={handleChange}
            required
          />
          <button type="submit" style={styles.button} disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <p style={styles.footerText}>
          Don't have an account?{' '}
          <Link to="/signup" state={location.state} style={styles.link}>
            Register here
          </Link>
          .
        </p>
      </div>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    backgroundColor: '#f8f9fa',
    padding: '20px',
  },
  card: {
    backgroundColor: '#fff',
    padding: '32px 40px 40px',
    borderRadius: '12px',
    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.1), 0 4px 12px rgba(0, 0, 0, 0.05)',
    maxWidth: '450px',
    width: '100%',
    textAlign: 'center',
    transition: 'transform 0.3s ease, box-shadow 0.3s ease',
  },
  topActions: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
    gap: '10px',
  },
  backButton: {
    padding: '7px 14px',
    backgroundColor: 'transparent',
    color: '#475569',
    border: '1px solid #cbd5e1',
    borderRadius: '20px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  homeButton: {
    padding: '7px 14px',
    backgroundColor: '#f1f5f9',
    color: '#0f172a',
    border: '1px solid #cbd5e1',
    borderRadius: '20px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  enrollNotice: {
    fontSize: '14px',
    color: '#155724',
    backgroundColor: '#e9f7ef',
    border: '1px solid #c3e6cb',
    borderRadius: '8px',
    padding: '10px 14px',
    marginBottom: '12px',
  },
  title: {
    fontSize: '28px',
    fontWeight: '700',
    color: '#212529',
    marginBottom: '16px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    width: '100%',
  },
  input: {
    margin: '10px 0',
    padding: '12px',
    width: '100%',
    border: '1px solid #ced4da',
    borderRadius: '6px',
    fontSize: '16px',
    fontWeight: '500',
    boxSizing: 'border-box',
    outline: 'none',
    transition: 'border-color 0.3s ease',
  },
  button: {
    marginTop: '18px',
    padding: '12px 0',
    backgroundColor: '#28a745',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    fontSize: '17px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.3s ease, transform 0.3s ease',
    width: '100%',
  },
  footerText: {
    marginTop: '22px',
    fontSize: '14px',
    fontWeight: '500',
    color: '#6c757d',
  },
  link: {
    color: '#28a745',
    textDecoration: 'none',
    fontWeight: '500',
  },
};

export default Login;
