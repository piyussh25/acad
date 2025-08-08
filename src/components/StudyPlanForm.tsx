
import React, { useState, useEffect } from 'react';
import { Form, Button, Container, Row, Col } from 'react-bootstrap';
import { useUser } from '../contexts/UserContext';

interface StudyPlanFormProps {
  setRoadmap: React.Dispatch<React.SetStateAction<any[]>>;
}

interface Subject {
  name: string;
  bookName: string;
  material: string;
  pdf: string;
}

const StudyPlanForm: React.FC<StudyPlanFormProps> = ({ setRoadmap }) => {
  const [examName, setExamName] = useState('midsem exam');
  const [examDate, setExamDate] = useState('2025-09-15');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [availableSubjects, setAvailableSubjects] = useState<Subject[]>([]);
  const [studyTime, setStudyTime] = useState('');
  const [preparedness, setPreparedness] = useState(50);
  const { userId, addExam } = useUser();

  useEffect(() => {
    fetchSubjects();
  }, []);

  const fetchSubjects = async () => {
    try {
      const response = await fetch('https://acadguruback.onrender.com/api/subjects');
      const data = await response.json();
      if (response.ok) {
        setAvailableSubjects(data.subjects);
        if (data.subjects.length > 0) {
          setSelectedSubject(data.subjects[0].name); // Select first subject by default
        }
      } else {
        alert(data.message || 'Failed to fetch subjects');
      }
    } catch (error) {
      console.error('Error fetching subjects:', error);
      alert('An error occurred while fetching subjects.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!userId) {
      alert('Please log in to create a study plan.');
      return;
    }

    // Generate Roadmap
    const roadmapResponse = await fetch('https://acadguruback.onrender.com/api/generate-roadmap', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        examName,
        examDate,
        subjects: selectedSubject, // Use selected subject
        studyTime,
        preparedness,
      }),
    });

    const roadmapData = await roadmapResponse.json();
    setRoadmap(roadmapData);

    // Save Study Plan to Backend
    const savePlanResponse = await fetch('https://acadguruback.onrender.com/api/save-study-plan', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId,
        examName,
        examDate,
        subjects: selectedSubject, // Use selected subject
        studyTime,
        preparedness,
        roadmap: roadmapData,
      }),
    });

    const savePlanData = await savePlanResponse.json();
    if (savePlanResponse.ok) {
      addExam(savePlanData.exam);
      alert('Study plan generated and saved!');
    } else {
      alert(savePlanData.message || 'Failed to save study plan');
    }
  };

  return (
    <Container className="mt-4">
      <Row className="justify-content-md-center">
        <Col md={8}>
          <h3>Create Your Study Plan</h3>
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label>Exam Name</Form.Label>
              <Form.Control
                type="text"
                placeholder="e.g., Final Year Exam"
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Exam Date</Form.Label>
              <Form.Control
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Subject</Form.Label>
              <Form.Select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                required
              >
                <option value="">Select a Subject</option>
                {availableSubjects.map((subject) => (
                  <option key={subject.name} value={subject.name}>
                    {subject.name}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
            
            <Form.Group className="mb-3">
              <Form.Label>Daily Study Time (hours)</Form.Label>
              <Form.Control
                type="number"
                placeholder="e.g., 3"
                value={studyTime}
                onChange={(e) => setStudyTime(e.target.value)}
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Preparedness: {preparedness}%</Form.Label>
              <Form.Range
                value={preparedness}
                onChange={(e) => setPreparedness(parseInt(e.target.value))}
              />
            </Form.Group>
            <div className="d-grid">
              <Button variant="primary" type="submit">
                Generate Plan
              </Button>
            </div>
          </Form>
        </Col>
      </Row>
    </Container>
  );
};

export default StudyPlanForm;
