import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Login from './pages/Login';
import Universities from './pages/Universities';
import UniversityDetail from './pages/UniversityDetail';
import Majors from './pages/Majors';
import MajorDetail from './pages/MajorDetail';
import CrawledMajors from './pages/CrawledMajors';
import Cases from './pages/Cases';
import CaseDetail from './pages/CaseDetail';
import Services from './pages/Services';
import Articles from './pages/Articles';
import Advisors from './pages/Advisors';
import Profile from './pages/Profile';

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/universities" element={<Universities />} />
          <Route path="/universities/:id" element={<UniversityDetail />} />
          <Route path="/majors" element={<Majors />} />
          <Route path="/majors/:id" element={<MajorDetail />} />
          <Route path="/crawled-majors" element={<CrawledMajors />} />
          <Route path="/cases" element={<Cases />} />
          <Route path="/cases/:id" element={<CaseDetail />} />
          <Route path="/services" element={<Services />} />
          <Route path="/articles" element={<Articles />} />
          <Route path="/advisors" element={<Advisors />} />
          <Route path="/profile" element={<Profile />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
