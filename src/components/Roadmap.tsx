
import React from 'react';
import { ListGroup, Button } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../contexts/UserContext';

interface RoadmapProps {
  roadmap: {
    week: number;
    goal: string;
  }[];
  setDailyPlan: React.Dispatch<React.SetStateAction<any[]>>;
  examName: string; // Add examName prop
}

const Roadmap: React.FC<RoadmapProps> = ({ roadmap, setDailyPlan, examName }) => {
  const navigate = useNavigate();
  const { userId, userExams, updateExamRoadmap } = useUser();

  const handleStartWeek = async (week: number, goal: string) => {
    // In a real app, you'd also pass studyTime and preparedness from user input
    const studyTime = 3; // Placeholder
    const preparedness = 50; // Placeholder

    const response = await fetch('https://acadguruback.onrender.com/api/generate-daily-plan', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        goal,
        studyTime,
        preparedness,
      }),
    });

    const data = await response.json();
    setDailyPlan(data);

    // Update the user's exam data in the context and backend
    if (userId) {
      const updatedRoadmap = userExams.find(exam => exam.examName === examName)?.roadmap.map((item: any) =>
        item.week === week ? { ...item, dailyPlan: data } : item
      );
      if (updatedRoadmap) {
        updateExamRoadmap(examName, updatedRoadmap);
        // Also save to backend if needed, but updateExamRoadmap handles context
      }
    }

    navigate(`/week/${week}`, { state: { goal, dailyPlan: data, examName } });
  };

  return (
    <div className="mt-4">
      <h3>Study Roadmap</h3>
      <ListGroup>
        {Array.isArray(roadmap) && roadmap.map((item, index) => (
          <ListGroup.Item key={index} className="d-flex justify-content-between align-items-center">
            <div>
              <strong>Week {item.week}:</strong> {item.goal}
            </div>
            <Button variant="primary" size="sm" onClick={() => handleStartWeek(item.week, item.goal)}>
              Start
            </Button>
          </ListGroup.Item>
        ))}
      </ListGroup>
    </div>
  );
};

export default Roadmap;
