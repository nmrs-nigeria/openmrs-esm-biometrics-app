import React, { useEffect, useState } from 'react';

const BIOMETRIC_URL = 'http://localhost:2018/api/FingerPrint';

const RecaptureFingerprint = ({ patientId, fingerLabel, position, onCaptureSuccess }) => {
  const [loading, setLoading] = useState(false);

  const recaptureFP = async () => {
    try {
      setLoading(true);
      const captureURL = `${BIOMETRIC_URL}/reCapturePrint?fingerPosition=${position}&patientId=${patientId}`;
      const res = await fetch(captureURL);

      if (!res.ok) {
        const errText = await res.text();
        alert(`System error: ${errText}`);
        return;
      }

      const data = await res.json();
      setLoading(false);

      if (!data.ErrorMessage) {
        const imageData = `data:image/bmp;base64,${data.Image}`;
        const quality = data.ImageQuality;

        onCaptureSuccess({
          image: imageData,
          quality,
          position,
          fingerLabel,
        });

        if (quality >= 75) {
          alert(`${fingerLabel} recaptured with quality ${quality}% (Good)`);
        } else if (quality >= 60) {
          alert(`${fingerLabel} recaptured with quality ${quality}% (Fair)`);
        } else {
          alert(`${fingerLabel} recaptured with quality ${quality}% (Poor)`);
        }
      } else if (data.ErrorCode === '-1') {
        alert('Fingerprint is of low quality, kindly recapture');
      } else {
        alert(data.ErrorMessage);
      }
    } catch (error) {
      setLoading(false);
      alert(`System error. Please check that the Biometric service is running.\n${error.message}`);
    }
  };

  return (
    <div>
      <button onClick={recaptureFP} disabled={loading}>
        {loading ? 'Recapturing...' : `Recapture ${fingerLabel}`}
      </button>
    </div>
  );
};

export default RecaptureFingerprint;
