
import React, { createContext, useState, useContext, ReactNode } from 'react';

interface ExamData {
  examName: string;
  examDate: string;
  subjects: string;
  weakAreas: string;
  studyTime: string;
  preparedness: number;
  roadmap: any[];
}

interface UserContextType {
  userId: string | null;
  userName: string | null;
  userBranch: string | null;
  userExams: ExamData[];
  login: (id: string, name: string, branch: string, exams: ExamData[]) => void;
  logout: () => void;
  addExam: (exam: ExamData) => void;
  updateExamRoadmap: (examName: string, newRoadmap: any[]) => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [userId, setUserId] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [userBranch, setUserBranch] = useState<string | null>(null);
  const [userExams, setUserExams] = useState<ExamData[]>([]);

  const login = (id: string, name: string, branch: string, exams: ExamData[]) => {
    setUserId(id);
    setUserName(name);
    setUserBranch(branch);
    setUserExams(exams);
  };

  const logout = () => {
    setUserId(null);
    setUserName(null);
    setUserBranch(null);
    setUserExams([]);
  };

  const addExam = (exam: ExamData) => {
    setUserExams(prevExams => [...prevExams, exam]);
  };

  const updateExamRoadmap = (examName: string, newRoadmap: any[]) => {
    setUserExams(prevExams =>
      prevExams.map(exam =>
        exam.examName === examName ? { ...exam, roadmap: newRoadmap } : exam
      )
    );
  };

  return (
    <UserContext.Provider value={{ userId, userName, userBranch, userExams, login, logout, addExam, updateExamRoadmap }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};
