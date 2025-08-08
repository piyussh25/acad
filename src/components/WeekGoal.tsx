
import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Button, Card, Modal, Form } from 'react-bootstrap';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
import { useParams, useLocation } from 'react-router-dom';
import { useUser } from '../contexts/UserContext';

interface DailyPlanItem {
  day: string;
  task: string;
  completed: boolean;
}

const WeekGoal: React.FC = () => {
  const { weekNumber } = useParams<{ weekNumber: string }>();
  const location = useLocation();
  const { examName, dailyPlan: dailyPlanFromLocation } = location.state || { examName: '', dailyPlan: [] };

  const { userId, userExams, updateExamRoadmap } = useUser();

  const currentExam = userExams.find(exam => exam.examName === examName);
  const currentWeekData = currentExam?.roadmap.find(week => week.week === parseInt(weekNumber || '1'));

  const [dailyPlan, setDailyPlan] = useState<DailyPlanItem[]>(Array.isArray(dailyPlanFromLocation) && dailyPlanFromLocation.length > 0 ? dailyPlanFromLocation : (Array.isArray(currentWeekData?.dailyPlan) ? currentWeekData?.dailyPlan : []));
  const [progress, setProgress] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [selectedTaskIndex, setSelectedTaskIndex] = useState<number | null>(null);

  useEffect(() => {
    if (dailyPlan.length > 0) {
      const completedTasks = dailyPlan.filter(task => task.completed).length;
      const newProgress = (completedTasks / dailyPlan.length) * 100;
      setProgress(isNaN(newProgress) ? 0 : newProgress);
    }
  }, [dailyPlan]);

  const handleMarkAsCompleted = async (index: number) => {
    setSelectedTaskIndex(index);
    setShowModal(true);
  };

  const handleCloseModal = async () => {
    setShowModal(false);
    if (selectedTaskIndex !== null && userId && currentExam && currentWeekData) {
      const updatedDailyPlan = [...dailyPlan];
      updatedDailyPlan[selectedTaskIndex].completed = true;
      setDailyPlan(updatedDailyPlan);

      // Update backend
      await fetch('https://acadguruback.onrender.com/api/update-task-completion', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          examName: currentExam.examName,
          week: currentWeekData.week,
          day: updatedDailyPlan[selectedTaskIndex].day,
          completed: true,
        }),
      });

      // Update context (optional, but good for immediate UI consistency)
      const newRoadmap = currentExam.roadmap.map((week: any) =>
        week.week === currentWeekData.week ? { ...week, dailyPlan: updatedDailyPlan } : week
      );
      updateExamRoadmap(currentExam.examName, newRoadmap);

      setSelectedTaskIndex(null);
    }
  };

  const todayTask = dailyPlan.find(task => !task.completed);

  return (
    <Container className="mt-5">
      <Row className="justify-content-md-center">
        <Col md={8}>
          <Card className="text-center p-4 shadow-sm mb-4">
            <Card.Body>
              <Card.Title as="h2" className="mb-4">Week {weekNumber} Goal</Card.Title>
              <Card.Text className="lead mb-4">{currentWeekData?.goal}</Card.Text>

              <div style={{ width: 200, height: 200, margin: '0 auto 30px' }}>
                <CircularProgressbar
                  value={progress}
                  text={`${progress.toFixed(0)}%`}
                  styles={buildStyles({
                    rotation: 0.25,
                    strokeLinecap: 'butt',
                    textSize: '16px',
                    pathTransitionDuration: 0.5,
                    pathColor: `rgba(62, 152, 199, ${progress / 100})`,
                    textColor: '#f88',
                    trailColor: '#d6d6d6',
                    backgroundColor: '#3e98c7',
                  })}
                />
              </div>

              {todayTask ? (
                <Card className="mt-4 p-3">
                  <Card.Title>Today's Task</Card.Title>
                  <Card.Text>{todayTask.task}</Card.Text>
                  <Button variant="success" onClick={() => handleMarkAsCompleted(dailyPlan.indexOf(todayTask))}>
                    Mark as Completed
                  </Button>
                </Card>
              ) : (
                <Card className="mt-4 p-3">
                  <Card.Title>All tasks for this week completed!</Card.Title>
                  <Button variant="success" disabled>
                    Completed!
                  </Button>
                </Card>
              )}
            </Card.Body>
          </Card>

          <h3 className="mt-4">Full Weekly Plan</h3>
          <Row xs={1} md={2} lg={3} className="g-4">
            {dailyPlan.map((item, index) => (
              <Col key={index}>
                <Card className={`h-100 ${item.completed ? 'border-success bg-light' : ''}`}>
                  <Card.Body>
                    <Card.Title>{item.day}</Card.Title>
                    <Card.Text>{item.task}</Card.Text>
                    {item.completed && <span className="text-success">&#10003; Completed</span>}
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>
        </Col>
      </Row>

      <Modal show={showModal} onHide={handleCloseModal}>
        <Modal.Header closeButton>
          <Modal.Title>Verify Task Completion</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>What was the most important concept you learned?</p>
          <Form.Control as="textarea" rows={3} />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="primary" onClick={handleCloseModal}>
            Submit
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default WeekGoal;
