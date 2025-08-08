
import React, { useState, useEffect } from 'react';
import { Container, Row, Col, ProgressBar, Card, Button } from 'react-bootstrap';
import StudyPlanForm from './StudyPlanForm';
import Roadmap from './Roadmap';
import DailyPlanner from './DailyPlanner';
import { useUser } from '../contexts/UserContext';

interface RoadmapItem {
  week: number;
  goal: string;
}

interface DailyPlanItem {
  day: string;
  task: string;
}

const Dashboard: React.FC = () => {
  const { userId, userExams } = useUser();
  const [selectedExam, setSelectedExam] = useState<any | null>(null);
  const [dailyPlan, setDailyPlan] = useState<DailyPlanItem[]>([]);

  // Placeholder data
  const motivationalMessage = "Believe you can and you're halfway there.";
  const progress = 65;

  useEffect(() => {
    if (userExams.length > 0 && !selectedExam) {
      setSelectedExam(userExams[0]); // Select the first exam by default
    }
  }, [userExams, selectedExam]);

  return (
    <Container className="mt-5">
      <Row>
        <Col>
          <h2>Dashboard</h2>
          <p className="lead">{motivationalMessage}</p>
        </Col>
      </Row>
      <Row className="mt-4">
        <Col>
          <h4>Your Progress</h4>
          <ProgressBar now={progress} label={`${progress}%`} />
        </Col>
      </Row>

      <h3 className="mt-4">Your Exams</h3>
      {userExams.length === 0 ? (
        <p>No exams found. Create a new study plan below!</p>
      ) : (
        <Row>
          {userExams.map((exam, index) => (
            <Col md={4} key={index} className="mb-3">
              <Card>
                <Card.Body>
                  <Card.Title>{exam.examName}</Card.Title>
                  <Card.Text>Date: {exam.examDate}</Card.Text>
                  <Button variant="primary" onClick={() => setSelectedExam(exam)}>
                    View Plan
                  </Button>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      )}

      {selectedExam && (
        <div className="mt-5">
          <h3>{selectedExam.examName} Study Plan</h3>
          <Roadmap roadmap={selectedExam.roadmap} setDailyPlan={setDailyPlan} examName={selectedExam.examName} />
          <DailyPlanner dailyPlan={dailyPlan} />
        </div>
      )}

      <hr className="my-5" />
      <StudyPlanForm setRoadmap={(newRoadmap) => {
        // When a new roadmap is generated, we need to update the selected exam's roadmap
        // This is a simplified approach for the prototype.
        setSelectedExam((prevExam: any) => prevExam ? { ...prevExam, roadmap: newRoadmap } : null);
      }} />
    </Container>
  );
};

export default Dashboard;
