import { MdPersonalVideo } from "react-icons/md";
import { GiCheckMark } from "react-icons/gi";
import { FaBookOpen } from "react-icons/fa";
import { Link } from "react-router-dom";

function Features() {
  return (
    <>
      <div
        className="container px-4 py-5"
        id="hanging-icons"
        style={{
          marginLeft: "20px",
          marginRight: "20px",
          width: "100%",
          maxWidth: "98%",
          marginTop: '45px', marginBottom: '85px'
        }}
      >
        <h2 className="pb-2 border-bottom" style={{ fontSize: "2.5em" }}>
          Key Features
        </h2>
        <div className="row g-4 py-5 row-cols-1 row-cols-lg-3">
          <div className="col d-flex align-items-start">
            <div className="icon-square text-body-emphasis bg-body-secondary d-inline-flex align-items-center justify-content-center fs-4 flex-shrink-0 me-3">
              <MdPersonalVideo style={{ width: "2em", height: "2em" }} />
            </div>
            <div>
              <h3 className="fs-2 text-body-emphasis">
                Personalized Learning Paths
              </h3>
              <p>
              Get tailored course recommendations based on your current skills and future goals to enhance your learning experience.
              </p>
              <Link to="/courses" className="btn btn-primary">
                Explore Courses
              </Link>
            </div>
          </div>
          <div className="col d-flex align-items-start">
            <div className="icon-square text-body-emphasis bg-body-secondary d-inline-flex align-items-center justify-content-center fs-4 flex-shrink-0 me-3">
              <GiCheckMark style={{ width: "2em", height: "2em" }} />
            </div>
            <div>
              <h3 className="fs-2 text-body-emphasis">
                Skill Assessments and Quizzes
              </h3>
              <p>
                Participate in interactive, level-based quizzes that assess your
                knowledge and help you identify the best courses that will
                enhance your skills effectively and efficiently.
              </p>
              <Link to="/skill-assessment" className="btn btn-primary">
                Start Assessment
              </Link>
            </div>
          </div>
          <div className="col d-flex align-items-start">
            <div className="icon-square text-body-emphasis bg-body-secondary d-inline-flex align-items-center justify-content-center fs-4 flex-shrink-0 me-3">
              <FaBookOpen style={{ width: "2em", height: "2em" }} />
            </div>
            <div>
              <h3 className="fs-2 text-body-emphasis">
                Comprehensive Course Catalog
              </h3>
              <p>
                Explore a wide range of courses across various fields, ensuring
                there's something for everyone—whether you're a beginner or
                looking to advance your skills.
              </p>
              <Link to="/courses" className="btn btn-primary">
                View All Courses
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Features;
