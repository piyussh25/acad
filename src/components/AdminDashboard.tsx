
import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Form, Button, ListGroup, Card } from 'react-bootstrap';

interface Subject {
  name: string;
  bookName: string;
  material: string;
  pdf: string; // This will now store either URL or local path
  driveLink: string; // New: Google Drive Link
  syllabus: string; // New: Syllabus URL or local path
}

const AdminDashboard: React.FC = () => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectBookName, setNewSubjectBookName] = useState('');
  const [newSubjectMaterial, setNewSubjectMaterial] = useState('');
  const [newSubjectPdfUrl, setNewSubjectPdfUrl] = useState(''); // For PDF URL
  const [newSubjectPdfFile, setNewSubjectPdfFile] = useState<File | null>(null); // For PDF file upload
  const [newSubjectDriveLink, setNewSubjectDriveLink] = useState(''); // For Google Drive Link
  const [newSubjectSyllabusUrl, setNewSubjectSyllabusUrl] = useState(''); // For Syllabus URL
  const [newSubjectSyllabusFile, setNewSubjectSyllabusFile] = useState<File | null>(null); // For Syllabus file upload

  useEffect(() => {
    fetchSubjects();
  }, []);

  const fetchSubjects = async () => {
    try {
      const response = await fetch('https://acadguruback.onrender.com/api/subjects');
      const data = await response.json();
      if (response.ok) {
        setSubjects(data.subjects);
      } else {
        alert(data.message || 'Failed to fetch subjects');
      }
    } catch (error) {
      console.error('Error fetching subjects:', error);
      alert('An error occurred while fetching subjects.');
    }
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();

    const formData = new FormData();
    formData.append('name', newSubjectName);
    formData.append('bookName', newSubjectBookName);
    formData.append('material', newSubjectMaterial);
    if (newSubjectPdfUrl) {
      formData.append('pdfUrl', newSubjectPdfUrl);
    }
    if (newSubjectPdfFile) {
      formData.append('pdfFile', newSubjectPdfFile);
    }
    if (newSubjectDriveLink) {
      formData.append('driveLink', newSubjectDriveLink);
    }
    if (newSubjectSyllabusUrl) {
      formData.append('syllabusUrl', newSubjectSyllabusUrl);
    }
    if (newSubjectSyllabusFile) {
      formData.append('syllabusFile', newSubjectSyllabusFile);
    }

    try {
      const response = await fetch('https://acadguruback.onrender.com/api/add-subject', {
        method: 'POST',
        body: formData, // Use FormData for file uploads
      });

      const data = await response.json();
      if (response.ok) {
        alert(data.message);
        setNewSubjectName('');
        setNewSubjectBookName('');
        setNewSubjectMaterial('');
        setNewSubjectPdfUrl('');
        setNewSubjectPdfFile(null);
        setNewSubjectDriveLink('');
        setNewSubjectSyllabusUrl('');
        setNewSubjectSyllabusFile(null);
        fetchSubjects(); // Refresh the list
      } else {
        alert(data.message || 'Failed to add subject');
      }
    } catch (error) {
      console.error('Error adding subject:', error);
      alert('An error occurred while adding the subject.');
    }
  };

  return (
    <Container className="mt-5">
      <Row>
        <Col>
          <h1 className="text-center">Admin Dashboard</h1>
        </Col>
      </Row>

      <Row className="mt-4">
        <Col md={6}>
          <Card className="p-3 shadow-sm">
            <Card.Title>Add New Subject</Card.Title>
            <Form onSubmit={handleAddSubject}>
              <Form.Group className="mb-3">
                <Form.Label>Subject Name</Form.Label>
                <Form.Control
                  type="text"
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  required
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Book Name (e.g., Operating System Concepts)</Form.Label>
                <Form.Control
                  type="text"
                  value={newSubjectBookName}
                  onChange={(e) => setNewSubjectBookName(e.target.value)}
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Material (e.g., key topics, links)</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={newSubjectMaterial}
                  onChange={(e) => setNewSubjectMaterial(e.target.value)}
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>PDF URL</Form.Label>
                <Form.Control
                  type="text"
                  value={newSubjectPdfUrl}
                  onChange={(e) => setNewSubjectPdfUrl(e.target.value)}
                  placeholder="Enter PDF URL"
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Upload PDF File</Form.Label>
                <Form.Control
                  type="file"
                  accept=".pdf"
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    if (e.target.files && e.target.files[0]) {
                      setNewSubjectPdfFile(e.target.files[0]);
                      setNewSubjectPdfUrl(''); // Clear URL if file is uploaded
                    }
                  }}
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Google Drive Link</Form.Label>
                <Form.Control
                  type="text"
                  value={newSubjectDriveLink}
                  onChange={(e) => setNewSubjectDriveLink(e.target.value)}
                  placeholder="Enter Google Drive Link (Publicly Accessible)"
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Syllabus URL</Form.Label>
                <Form.Control
                  type="text"
                  value={newSubjectSyllabusUrl}
                  onChange={(e) => setNewSubjectSyllabusUrl(e.target.value)}
                  placeholder="Enter Syllabus URL"
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Upload Syllabus File</Form.Label>
                <Form.Control
                  type="file"
                  accept=".pdf, .txt"
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    if (e.target.files && e.target.files[0]) {
                      setNewSubjectSyllabusFile(e.target.files[0]);
                      setNewSubjectSyllabusUrl(''); // Clear URL if file is uploaded
                    }
                  }}
                />
              </Form.Group>
              <Button variant="primary" type="submit">
                Add Subject
              </Button>
            </Form>
          </Card>
        </Col>
        <Col md={6}>
          <Card className="p-3 shadow-sm">
            <Card.Title>Existing Subjects</Card.Title>
            {subjects.length === 0 ? (
              <p>No subjects added yet.</p>
            ) : (
              <ListGroup>
                {subjects.map((subject, index) => (
                  <ListGroup.Item key={index}>
                    <strong>{subject.name}</strong>
                    {subject.bookName && <p className="mb-0">Book: {subject.bookName}</p>}
                    {subject.material && <p className="mb-0">Material: {subject.material}</p>}
                    {subject.pdf && <p className="mb-0">PDF: {subject.pdf.startsWith('/uploads/') ? 'Uploaded File' : subject.pdf}</p>}
                    {subject.driveLink && <p className="mb-0">Drive Link: {subject.driveLink}</p>}
                    {subject.syllabus && <p className="mb-0">Syllabus: {subject.syllabus.startsWith('/uploads/') ? 'Uploaded File' : subject.syllabus}</p>}
                  </ListGroup.Item>
                ))}
              </ListGroup>
            )}
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default AdminDashboard;
