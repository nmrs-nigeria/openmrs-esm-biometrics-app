import React from 'react';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import PatientBiometricDashboard from './patient-biometric-dashboard.component';
import { getPatientUuidFromStore } from './store/patient-chart-store';

const Root: React.FC = () => {
  const { t } = useTranslation();

  // Example hardcoded values for demonstration
  const patientId = '6f689b7a-ffcb-11e9-801d-ace2d380110c'; //getPatientUuidFromStore();

  const patientName = '';

  return (
    <BrowserRouter basename={`${window.spaBase}/patients/${patientId}`}>
      <Routes>
        <Route path="/" element={<PatientBiometricDashboard patientId={patientId} patientName={patientName} />} />
      </Routes>
    </BrowserRouter>
  );
};

export default Root;
