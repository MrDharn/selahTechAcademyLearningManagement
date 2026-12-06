import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthentication } from '../context/AuthenticationContext';
import { sendApiRequest } from '../services/applicationProgrammingInterfaceClient';
import type { ScholarshipProgramResponse } from '../types/applicationTypes';
import '../styles/landingPageStyles.css';
import '../styles/landingSplitStyles.css';

const ACADEMY_ADDRESS = '2nd Floor, Cisco Building, Opposite Oyemekun Grammar School, Oyemekun Akure, Akure Ondo State.';
const ACADEMY_PHONE_DISPLAY = '(+234) 906 959 6833';
const ACADEMY_PHONE_DIALABLE = '+2349069596833';
const ACADEMY_EMAIL_ADDRESS = 'info@selahtechacademy.com.ng';
const DEFAULT_SCHOLARSHIP_DISCOUNT_PERCENTAGE = 50;

const COURSE_HIGHLIGHTS = [
  {
    courseHighlightTitle: 'Data Analytics',
    courseHighlightIcon: '📊',
    courseHighlightDescription: 'Learn how to collect, analyze, and interpret complex data sets using modern tools such as Python, SQL, Power BI and more.',
  },
  {
    courseHighlightTitle: 'Cyber Security and Ethical Hacking',
    courseHighlightIcon: '🛡️',
    courseHighlightDescription: 'Learn how to protect networks, systems, and data from malicious attacks.',
  },
  {
    courseHighlightTitle: 'Web Development',
    courseHighlightIcon: '🌐',
    courseHighlightDescription: 'Learn how to design, build, and deploy dynamic web applications.',
  },
  {
    courseHighlightTitle: 'Graphic Design',
    courseHighlightIcon: '🎨',
    courseHighlightDescription: 'Learn how to create stunning visual content using industry-leading design tools.',
  },
  {
    courseHighlightTitle: 'UI/UX Design',
    courseHighlightIcon: '📱',
    courseHighlightDescription: 'Learn how to design intuitive and engaging digital products.',
  },
  {
    courseHighlightTitle: 'Forex Trading',
    courseHighlightIcon: '📈',
    courseHighlightDescription: 'Learn the fundamentals of currency trading, risk management, and technical analysis.',
  },
];

const LEARNING_JOURNEY_STEPS = [
  { stepTitle: 'Create your account', stepDescription: 'Sign up in a minute and get your personal learning dashboard.' },
  { stepTitle: 'Choose a course', stepDescription: 'Browse the courses, see what each one covers, and enroll securely online.' },
  { stepTitle: 'Learn lesson by lesson', stepDescription: 'Watch video lessons and take short quizzes that unlock the next lesson.' },
  { stepTitle: 'Earn your certificate', stepDescription: 'Complete the course and download your certificate as a PDF.' },
];

const STUDENT_TESTIMONIALS = [
  {
    testimonialText:
      'Selah Tech was a big contributing factor to my Data Analysis Career. They set me on the path, with the tools to go, holding my hands through the steps. Their data resources are top-notch.',
    studentName: 'Jayeoba Oluwaferanmi',
    studentLocation: 'Akure, Ondo State',
  },
  {
    testimonialText:
      'I have the privilege to attend Selah Tech Academy and I must say, it was a truly transformative experience! The tutors are exceptional providing top-notch mentoring and support throughout my journey.',
    studentName: 'Noah Kehinde',
    studentLocation: 'Abeokuta, Ogun State',
  },
  {
    testimonialText:
      "I've gained invaluable skills, knowledge, and confidence, which have opened many opportunities for me in the course of my cybersecurity journey.",
    studentName: 'Oludare Olabode Samson',
    studentLocation: 'U.S.A',
  },
  {
    testimonialText: 'I love Selah Tech Academy, I love the way you focus on practical, keep it up.',
    studentName: 'Queen C.',
    studentLocation: 'Victoria Island, Lagos',
  },
];

function extractInitialsFromName(fullName: string): string {
  return fullName
    .split(' ')
    .filter((namePart) => /[A-Za-z]/.test(namePart))
    .slice(0, 2)
    .map((namePart) => namePart[0].toUpperCase())
    .join('');
}

export function LandingPage() {
  const { currentUser } = useAuthentication();
  const startLearningDestination = !currentUser
    ? '/register'
    : currentUser.userRole === 'ADMIN'
      ? '/admin'
      : currentUser.userRole === 'INSTRUCTOR'
        ? '/instructor'
        : '/my-learning';
  const [scholarshipDiscountPercentage, setScholarshipDiscountPercentage] = useState(DEFAULT_SCHOLARSHIP_DISCOUNT_PERCENTAGE);
  // The program is not always open, so its call to action only appears while at least one course accepts applications.
  const [isScholarshipProgramOpen, setIsScholarshipProgramOpen] = useState(false);

  useEffect(() => {
    sendApiRequest<ScholarshipProgramResponse>('/scholarship/courses')
      .then((scholarshipProgram) => {
        setScholarshipDiscountPercentage(scholarshipProgram.scholarshipDiscountPercentage);
        setIsScholarshipProgramOpen(scholarshipProgram.courses.length > 0);
      })
      .catch(() => setIsScholarshipProgramOpen(false));
  }, []);

  return (
    <main className="landing-page" id="top">
      {/* 1. Hero: message on the left, a visual panel on the right. */}
      <section className="ls-split ls-hero">
        <div className="ls-split__text ls-hero__text">
          <p className="ls-eyebrow">Selah Tech Academy</p>
          <h1>Learn from the best. Build a career in tech.</h1>
          <p className="ls-lead">Practical, instructor-led courses with video lessons, quizzes and a certificate when you finish.</p>
          <div className="ls-actions">
            <Link to={startLearningDestination} className="ls-button ls-button--primary">
              {currentUser ? 'Go to my learning' : 'Start learning'}
            </Link>
            <Link to="/courses" className="ls-button ls-button--ghost">
              Explore courses
            </Link>
          </div>
          <ul className="ls-hero__facts">
            <li><strong>6+</strong> career courses</li>
            <li><strong>100%</strong> practical</li>
            <li><strong>PDF</strong> certificates</li>
          </ul>
        </div>
        <div className="ls-split__visual ls-hero__visual" aria-hidden="true">
          <div className="ls-hero__card ls-hero__card--one"><span>📊</span> Data Analytics</div>
          <div className="ls-hero__card ls-hero__card--two"><span>🌐</span> Web Development</div>
          <div className="ls-hero__card ls-hero__card--three"><span>🛡️</span> Cyber Security</div>
          <div className="ls-hero__progress">
            <small>Your progress</small>
            <div className="ls-hero__progress-track"><div className="ls-hero__progress-fill" /></div>
            <strong>72% complete</strong>
          </div>
        </div>
      </section>

      {/* 2. Courses: sticky intro on the left, the course list on the right. */}
      <section className="ls-split ls-section" id="courses">
        <div className="ls-split__text ls-sticky">
          <p className="ls-eyebrow">Courses</p>
          <h2>Pick a skill and start building</h2>
          <p className="ls-lead">Practical courses built around real skills employers and clients pay for.</p>
          <Link to="/courses" className="ls-button ls-button--primary">
            View all courses
          </Link>
        </div>
        <div className="ls-split__visual">
          <div className="ls-course-list">
            {COURSE_HIGHLIGHTS.map((courseHighlight) => (
              <article key={courseHighlight.courseHighlightTitle} className="ls-course-row">
                <span className="ls-course-row__icon" aria-hidden="true">
                  {courseHighlight.courseHighlightIcon}
                </span>
                <div>
                  <h3>{courseHighlight.courseHighlightTitle}</h3>
                  <p>{courseHighlight.courseHighlightDescription}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 3. How it works: steps on the left, the intro on the right (mirrored). */}
      <section className="ls-split ls-split--reverse ls-section ls-section--tinted" id="about">
        <div className="ls-split__text ls-sticky">
          <p className="ls-eyebrow">How it works</p>
          <h2>From sign-up to certificate, all in one place</h2>
          <p className="ls-lead">No scheduling headaches: learn at your own pace and unlock each lesson as you go.</p>
        </div>
        <div className="ls-split__visual">
          <ol className="ls-steps">
            {LEARNING_JOURNEY_STEPS.map((journeyStep, stepIndex) => (
              <li key={journeyStep.stepTitle} className="ls-steps__item">
                <span className="ls-steps__number">{stepIndex + 1}</span>
                <div>
                  <h3>{journeyStep.stepTitle}</h3>
                  <p>{journeyStep.stepDescription}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. Testimonials: intro on the left, quotes on the right. */}
      <section className="ls-split ls-section" id="testimonials">
        <div className="ls-split__text ls-sticky">
          <p className="ls-eyebrow">Student stories</p>
          <h2>What our students have to say</h2>
          <p className="ls-lead">Hundreds of students have learned, built and grown with Selah Tech Academy.</p>
        </div>
        <div className="ls-split__visual">
          <div className="ls-quotes">
            {STUDENT_TESTIMONIALS.map((testimonial) => (
              <figure key={testimonial.studentName} className="ls-quote">
                <blockquote>{testimonial.testimonialText}</blockquote>
                <figcaption>
                  <span className="ls-quote__avatar" aria-hidden="true">
                    {extractInitialsFromName(testimonial.studentName)}
                  </span>
                  <span>
                    <strong>{testimonial.studentName}</strong>
                    <small>From {testimonial.studentLocation}</small>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Call to action on the left, contact details on the right. */}
      <section className="ls-split ls-contact" id="contact">
        <div className="ls-split__text ls-contact__cta">
          <h2>Join our hundreds of students today!</h2>
          <p className="ls-lead">“Empowering every person and organization in Nigeria to achieve more”</p>
          <Link to={startLearningDestination} className="ls-button ls-button--light">
            {currentUser ? 'Go to my learning' : 'Start learning'}
          </Link>
        </div>
        <div className="ls-split__visual ls-contact__details">
          <h3>Visit or contact us</h3>
          <address>
            <p>
              <span aria-hidden="true">📍</span> {ACADEMY_ADDRESS}
            </p>
            <p>
              <span aria-hidden="true">📞</span> <a href={`tel:${ACADEMY_PHONE_DIALABLE}`}>{ACADEMY_PHONE_DISPLAY}</a>
            </p>
            <p>
              <span aria-hidden="true">✉️</span> <a href={`mailto:${ACADEMY_EMAIL_ADDRESS}`}>{ACADEMY_EMAIL_ADDRESS}</a>
            </p>
          </address>
        </div>
      </section>

      {/* Last element of the page: the scholarship call to action, shown only while the program is open. */}
      <section className="landing-scholarship" id="scholarship">
        {isScholarshipProgramOpen && (
          <>
            <p className="landing-scholarship__badge">Scholarship Program</p>
            <h2>Get {scholarshipDiscountPercentage}% off your course</h2>
            <p>Can’t afford the full price? Apply for our scholarship program and, once approved, learn at {scholarshipDiscountPercentage}% less.</p>
            <Link to="/scholarship" className="landing-button landing-button--amber">
              Apply for Scholarship
            </Link>
          </>
        )}
        <Link to="/verify" className="landing-scholarship__verify-link">
          Verify a certificate
        </Link>
        <p className="landing-scholarship__copyright">Copyright © {new Date().getFullYear()} Selah Tech Academy</p>
      </section>
    </main>
  );
}
