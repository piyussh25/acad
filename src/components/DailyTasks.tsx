
import React, { useState } from 'react';
import { ListGroup, Button, Modal, Form } from 'react-bootstrap';

interface Task {
  id: number;
  text: string;
  completed: boolean;
}

const DailyTasks: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([
    { id: 1, text: 'Review Algebra concepts', completed: false },
    { id: 2, text: 'Practice organic chemistry problems', completed: false },
    { id: 3, text: 'Read a chapter of history', completed: false },
  ]);
  const [showModal, setShowModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  const handleComplete = (task: Task) => {
    setSelectedTask(task);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    if (selectedTask) {
      setTasks(
        tasks.map((t) =>
          t.id === selectedTask.id ? { ...t, completed: true } : t
        )
      );
    }
  };

  return (
    <div className="mt-4">
      <h3>Today's Tasks</h3>
      <ListGroup>
        {tasks.map((task) => (
          <ListGroup.Item
            key={task.id}
            className={`d-flex justify-content-between align-items-center ${task.completed ? 'list-group-item-success' : ''}`}>
            {task.text}
            {!task.completed && (
              <Button variant="success" size="sm" onClick={() => handleComplete(task)}>
                Complete
              </Button>
            )}
          </ListGroup.Item>
        ))}
      </ListGroup>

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
    </div>
  );
};

export default DailyTasks;
