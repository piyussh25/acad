
import React from 'react';
import { ListGroup } from 'react-bootstrap';

interface DailyPlannerProps {
  dailyPlan: {
    day: string;
    task: string;
  }[];
}

const DailyPlanner: React.FC<DailyPlannerProps> = ({ dailyPlan }) => {
  return (
    <div className="mt-4">
      <h3>This Week's Daily Plan</h3>
      <ListGroup>
        {Array.isArray(dailyPlan) && dailyPlan.map((item, index) => (
          <ListGroup.Item key={index}>
            <strong>{item.day}:</strong> {item.task}
          </ListGroup.Item>
        ))}
      </ListGroup>
    </div>
  );
};

export default DailyPlanner;
