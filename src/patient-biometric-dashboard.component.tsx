import React, { useEffect, useState } from 'react';
import styles from './root.scss';
import loadingGif from './assets/images/Sa7X.gif';
import RecaptureFingerprint from './components/RecaptureFingerprint';

const BIOMETRIC_URL = 'http://localhost:2018/api/FingerPrint';

const fingerLabels = [
  '',
  'RightThumb',
  'RightIndex',
  'RightMiddle',
  'RightWedding',
  'RightSmall',
  'LeftThumb',
  'LeftIndex',
  'LeftMiddle',
  'LeftWedding',
  'LeftSmall',
];

const fingerImages = [
  '',
  require('./assets/images/RIGHT_THUMB.png'),
  require('./assets/images/RIGHT_INDEX.png'),
  require('./assets/images/RIGHT_MIDDLE.png'),
  require('./assets/images/RIGHT_RING.png'),
  require('./assets/images/RIGHT_LITTLE.png'),
  require('./assets/images/LEFT_THUMB.png'),
  require('./assets/images/LEFT_INDEX.png'),
  require('./assets/images/LEFT_MIDDLE.png'),
  require('./assets/images/LEFT_RING.png'),
  require('./assets/images/LEFT_LITTLE.png'),
];

const apiFingerPosition = {
  RightThumb: 1,
  RightIndex: 2,
  RightMiddle: 3,
  RightWedding: 4,
  RightSmall: 5,
  LeftThumb: 6,
  LeftIndex: 7,
  LeftMiddle: 8,
  LeftWedding: 9,
  LeftSmall: 10,
};

const PatientBiometricDashboard = ({ patientId, patientName }) => {
  //const [alertMsg, setAlertMsg] = useState('');
  const [images, setImages] = useState(Array(11).fill(''));
  const [qualities, setQualities] = useState(Array(11).fill(0));
  const [invalid, setInvalid] = useState(Array(11).fill(''));
  //const [duplicates, setDuplicates] = useState(Array(11).fill(false));
  const [recaptureCount, setRecaptureCount] = useState(0);
  const [modal, setModal] = useState('none');
  const [hasPreviousCapture, setHasPreviousCapture] = useState(false);
  const [capturedPrint, setCapturedPrint] = useState<any[]>([]);
  const [showVerifyBtn, setShowVerifyBtn] = useState(true);
  const [showNextRecaptureFlag, setShowNextRecaptureFlag] = useState(false);
  const [showBaseReplacementFlag, setShowBaseReplacementFlag] = useState(false);

  const [showModalNoMatchReplace, setShowModalNoMatchReplace] = useState(false);
  const [showModalMatch, setShowModalMatch] = useState(false);
  const [showModalNoMatchSaved, setShowModalNoMatchSaved] = useState(false);
  const [recaptureMessage, setRecaptureMessage] = useState('');

  // Load captured fingerprints and recapture count
  useEffect(() => {
    // Check and load captured fingerprints
    fetch(`${BIOMETRIC_URL}/CheckForPreviousCapture?PatientUUID=${patientId}`)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Biometric service returned ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        const imgs = [...images];
        const quals = [...qualities];
        const inval = [...invalid];
        let found = false;

        data?.forEach((fp) => {
          const idx = fingerLabels.findIndex((label) => label === fp.fingerPositions);
          if (idx !== -1) {
            found = true;
            //alert("Base Finger Print already captured for this patient");
            //imgs[idx] = `data:image/png;base64,${fp.template}`;
            quals[idx] = fp.imageQuality;
            inval[idx] = fp.qualityFlag;
          }
        });

        setImages(imgs);
        setQualities(quals);
        setInvalid(inval);
        setHasPreviousCapture(found);
      })
      .catch((err) => {
        alert(`Error loading fingerprints: ${err.message || 'Biometric service not available'}`);
      });

    // Check and load recapture count
    fetch(`${BIOMETRIC_URL}/recaptureCount`)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Biometric service returned ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        console.log('recapture count data:', data[0]);
        setRecaptureCount(data[0] || 0);
        if (data[1] > 0) {
          setShowBaseReplacementFlag(true);
        }
      })
      .catch((err) => {
        alert(`Error loading recapture count: ${err.message || 'Biometric service not available'}`);
      });

    // Perform base check for recapture
    getBaseCheck(recaptureCount);
  }, [patientId, recaptureCount]);

  //Checks for the recapture eligibility
  const getBaseCheck = async (recaptureCount) => {
    try {
      const res = await fetch(`${BIOMETRIC_URL}/recaptureBaseCheck`);
      if (!res.ok) throw new Error('Failed to fetch recaptureBaseCheck');
      const data = await res.json();

      console.log('recaptureBaseCheck data:', data);
      console.log('recaptureCount:', recaptureCount);

      if (Array.isArray(data) && data.length > 0) {
        const [isCapturedToday, isOver14Days] = data.map(String);
        const count = parseInt(recaptureCount);

        if (isCapturedToday === 'true') {
          setShowVerifyBtn(false);
          setShowNextRecaptureFlag(true);
        } else if (isCapturedToday === 'false' && isOver14Days === 'true' && count > 0) {
          setShowVerifyBtn(true);
          setShowNextRecaptureFlag(false);
        } else if (isCapturedToday === 'false' && isOver14Days === 'false' && count === 0) {
          setShowVerifyBtn(true);
          setShowNextRecaptureFlag(false);
        } else if (isOver14Days === 'false' && count > 0) {
          setShowNextRecaptureFlag(true);
        }
      }
    } catch (err) {
      alert('System error. Please check that the Biometric service is running');
      console.error(err);
    }
  };

  // Capture Base fingerprint
  const scanBase = async (idx) => {
    const label = fingerLabels[idx];
    const position = apiFingerPosition[label];
    console.log('Base FP position:', position);

    try {
      setModal('loading');
      const res = await fetch(`${BIOMETRIC_URL}/CapturePrint?fingerPosition=${position}`);

      if (!res.ok) {
        const errorText = await res.text();
        alert(`Error capturing ${label}: ${res.status} ${res.statusText} - ${errorText}`);
        return;
      }

      const data = await res.json();
      console.log('data:', data);

      if (data?.Image && data?.imageQuality >= 60 && data?.ErrorMessage === '') {
        const newImages = [...images];
        const newQuals = [...qualities];
        newImages[idx] = `data:image/png;base64,${data.Image}`;
        newQuals[idx] = data.imageQuality;
        setImages(newImages);
        setQualities(newQuals);

        const newCapturedPrint = [...capturedPrint];
        newCapturedPrint.push({
          //Manufacturer : null,
          //Model: null,
          //SerialNumber : null,
          ImageWidth: data.ImageWidth,
          ImageHeight: data.ImageHeight,
          ImageDPI: data.ImageDPI,
          ImageQuality: data.imageQuality,
          Image: null,
          ImageByte: null,
          Template: data.Template,
          FingerPositions: data.FingerPositions,
          //DateCreated : Date.now(), //verify the data set
          //Creator : null,
          qualityFlag: data.QualityFlag || 'valid',
          ErrorCode: data.ErrorCode,
          ErrorMessage: data.ErrorMessage,
        });
        console.log('newCapturedPrint', newCapturedPrint);
        setCapturedPrint(newCapturedPrint);
      } else if (data?.ErrorCode === -1 && data?.imageQuality < 60) {
        alert(`Low quality detected for ${label} (${data?.imageQuality ?? 'unknown'}%). Kindly try again.`);
      } else {
        alert(`Error capturing ${label}: ${data.ErrorMessage || 'Unknown error'}`);
      }
    } catch (error) {
      alert(`Failed to scan ${label}: ${error.message}`);
    } finally {
      setModal('none');
    }
  };

  // Recapture fingerprint
  const scanRecapture = async (idx) => {
    const label = fingerLabels[idx];
    const position = apiFingerPosition[label];
    console.log('Recapture FP position:', position);

    try {
      setModal('loading');
      const res = await fetch(
        `${BIOMETRIC_URL}/verificationCapturePrint?fingerPosition=${position}&&patientId=${patientId}`,
      );

      if (!res.ok) {
        const errorText = await res.text();
        alert(`Error capturing ${label}: ${res.status} ${res.statusText} - ${errorText}`);
        return;
      }

      const data = await res.json();
      console.log('data:', data);

      if (data?.Image && data?.imageQuality >= 60 && data?.ErrorMessage === '') {
        const newImages = [...images];
        const newQuals = [...qualities];
        newImages[idx] = `data:image/png;base64,${data.Image}`;
        newQuals[idx] = data.imageQuality;
        setImages(newImages);
        setQualities(newQuals);

        const newRecapturedPrint = [...capturedPrint];
        newRecapturedPrint.push({
          //Manufacturer : null,
          //Model: null,
          //SerialNumber : null,
          ImageWidth: data.ImageWidth,
          ImageHeight: data.ImageHeight,
          ImageDPI: data.ImageDPI,
          ImageQuality: data.imageQuality,
          Image: null,
          ImageByte: null,
          Template: data.Template,
          FingerPositions: data.FingerPositions,
          //DateCreated : Date.now(), //verify the data set
          //Creator : null,
          qualityFlag: data.QualityFlag || 'valid',
          ErrorCode: data.ErrorCode,
          ErrorMessage: data.ErrorMessage,
        });
        console.log('newRecapturedPrint', newRecapturedPrint);
        setCapturedPrint(newRecapturedPrint);
      } else if (data?.ErrorCode === -1 && data?.imageQuality < 60) {
        alert(`Low quality detected for ${label} (${data?.imageQuality ?? 'unknown'}%). Kindly try again.`);
      } else {
        alert(`Error capturing ${label}: ${data.ErrorMessage || 'Unknown error'}`);
      }
    } catch (error) {
      alert(`Failed to scan ${label}: ${error.message}`);
    } finally {
      setModal('none');
    }
  };

  // Save Base prints
  const handleBaseSave = () => {
    const confirmSave = window.confirm('Are you sure you want to save these base prints?');
    if (!confirmSave) return;

    setModal('loading');
    const saveUrl = `${BIOMETRIC_URL}/SaveToDatabase`;
    const model = { FingerPrintList: capturedPrint, PatientUUID: patientId };
    console.log('model:', model);
    fetch(saveUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(model),
    })
      .then((res) => res.json())
      .then((response) => {
        console.log('Base FP response', response);
        setModal('none');
        if (response?.ErrorMessage) {
          alert(response.ErrorMessage);
        } else {
          alert('Fingerprints saved successfully.');
        }
        window.location.reload();
      })
      .catch(() => {
        setModal('none');
        alert('System error. Please check that the Biometric service is running');
        window.location.reload();
      });
  };

  const handleRecaptureSave = async () => {
    const confirmSave = window.confirm('Are you sure you want to save these recaptured prints?');
    if (!confirmSave) return;

    setModal('loading');

    const saveUrl = `${BIOMETRIC_URL}/ReSaveFingerprintVerificationToDatabase`;
    const model = { FingerPrintList: capturedPrint, PatientUUID: patientId };

    try {
      const res = await fetch(saveUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(model),
      });

      const response = await res.json();
      setModal('none');

      const message = response?.ErrorMessage?.toString();

      // if (!message) {
      //   alert("Fingerprint Re-capture saved Successfully"); //Unexpected server response
      //   return window.location.reload();
      // }
      console.log('Recapture FP response', response);
      console.log('Recapture FP response', message);
      switch (message) {
        case undefined:
          alert('No Feedaback! Fingerprint Re-capture saved Successfully');
          window.location.reload();
          break;
        case 'NoMatchReplaceBase':
          setShowModalNoMatchReplace(true);
          break;
        case 'No Match! Fingerprint Re-capture saved Successfully':
          setRecaptureMessage(message);
          setShowModalNoMatchSaved(true);
          break;
        case 'Match! Fingerprint Re-capture saved Successfully':
        case 'Fingerprint Re-capture saved Successfully':
          setRecaptureMessage(message);
          setShowModalMatch(true);
          break;
        default:
          alert(message);
          window.location.reload();
      }
    } catch (error) {
      setModal('none');
      alert('System error. Please check that the Biometric service is running.');
      window.location.reload();
    }
  };

  const handleReplaceBase = async (replacestatus) => {
    setModal('loading');
    setShowModalNoMatchReplace(false);

    const saveUrl = `${BIOMETRIC_URL}/replaceBaseWithRecapture?patientId=${patientId}&rstatus=${replacestatus}`;

    try {
      const res = await fetch(saveUrl);
      if (!res.ok) throw new Error('Server error while replacing base');

      const response = await res.json();
      const message = response?.ErrorMessage?.toString();

      if (message) {
        console.log('Replace Base response', response);
        console.log('Replace Base response message', message);
        setShowModalNoMatchSaved(true);
        setRecaptureMessage(message);
        //window.location.reload();
      } else {
        window.location.reload();
      }
      window.location.reload();
    } catch (err) {
      alert('System error. Please check that the Biometric service is running.');
      window.location.reload();
    } finally {
      setModal('none');
    }
  };

  // delete patient biometric records
  const handleDelete = async () => {
    const confirmDelete = window.confirm('Are you sure you want to delete these prints?');
    if (!confirmDelete) return;

    setModal('loading');
    const deleteUrl = `${BIOMETRIC_URL}/deleteFingerPrint?patientId=${patientId}`;

    try {
      const res = await fetch(deleteUrl, { method: 'DELETE' });
      if (!res.ok) {
        const errorText = await res.text();
        alert(errorText || 'Failed to delete prints');
      } else {
        alert('Record deleted successfully!');
        handleReset();
      }
      window.location.reload();
    } catch (err) {
      alert('System error. Please check that the Biometric service is running');
      window.location.reload();
      console.error(err);
    } finally {
      setModal('none');
    }
  };

  const handleReset = () => {
    setImages(Array(11).fill(''));
    setQualities(Array(11).fill(0));
    setCapturedPrint([]);
    alert('');
  };

  const renderFingerCells = (range) =>
    range.map((idx) => (
      <td key={idx}>
        <img
          id={`img-${idx}`}
          src={images[idx] || fingerImages[idx]}
          alt={fingerLabels[idx]}
          height={160}
          width={160}
        />
        {qualities[idx] !== 0 && (
          <div
            className={styles['percent-circle']}
            style={{
              backgroundColor: qualities[idx] >= 75 ? 'green' : qualities[idx] >= 60 ? '#FFA500' : 'red',
              color: 'white',
            }}
          >
            {qualities[idx]}%
          </div>
        )}

        {invalid[idx] == 'invalid' && (
          <div
            className={styles['invalid-circle']}
            style={{
              backgroundColor: 'red',
              color: 'white',
            }}
          >
            {invalid[idx]}
          </div>
        )}
        <input
          type="button"
          value="Scan"
          onClick={hasPreviousCapture ? () => scanRecapture(idx) : () => scanBase(idx)}
          disabled={showNextRecaptureFlag}
          style={{
            marginLeft: '5px',
            backgroundColor:
              !showNextRecaptureFlag && hasPreviousCapture
                ? '#2c7a78'
                : showNextRecaptureFlag && hasPreviousCapture
                  ? '#66b8b5'
                  : !hasPreviousCapture
                    ? 'gray'
                    : '#bcbfc4',
            color: '#fff',
            cursor: showNextRecaptureFlag ? 'not-allowed' : 'pointer',
            padding: '0.4rem 1rem',
            border: 'none',
            borderRadius: '4px',
          }}
        />
      </td>
    ));

  return (
    <div>
      <div className={styles.customHeader}>
        <div className={styles.logo}>
          <div className={styles.logoInner}>
            {/* <LaboratoryPictogram /> */}
            <div className={styles.logoRight}>
              {/* <h3>Capture Patient Biometrics</h3> */}

              {/* {hasPreviousCapture && (
                  <input
                    type="button"
                    value="Delete Prints"
                    onClick={handleDelete}
                    style={{
                      backgroundColor: '#dc3545',
                      color: '#fff',
                      padding: '0.5rem 1rem',
                      border: 'none',
                      borderRadius: '4px',
                      marginLeft: '10px',
                    }}
                  />
                )}  */}

              {/* {showVerifyBtn && (
            <input type='button' value='Re-capture' id="fpVerifyBtn" onClick={handleRecaptureSave}
              disabled={capturedPrint.length < 6}
              style={{
                backgroundColor: capturedPrint.length >= 6 ? '#226b68' : 'gray',
                color: '#fff',
                cursor: capturedPrint.length >= 6 ? 'pointer' : 'not-allowed',
                padding: '0.5rem 1rem',
                border: 'none',
                borderRadius: '4px',
              }}/>
        )} */}

              {showNextRecaptureFlag && (
                <div
                  style={{
                    fontSize: '12px',
                    color: '#ffffff',
                    marginLeft: '0px',
                    padding: '2px',
                    backgroundColor: '#ba8b00',
                    borderRadius: '25px',
                    width: '660px',
                    float: 'left',
                    display: 'block',
                  }}
                >
                  You are not eligible for recapture. Please note that it must be at least two weeks since your last
                  capture.
                </div>
              )}

              {showBaseReplacementFlag && (
                <div
                  style={{
                    fontSize: '12px',
                    color: '#ffffff',
                    marginLeft: '20px',
                    padding: '2px',
                    backgroundColor: '#007bff',
                    borderRadius: '25px',
                    width: '300px',
                    float: 'right',
                    display: 'block',
                  }}
                >
                  The base fingerprint was replaced for this patient!
                </div>
              )}

              {/* Modal for replacing base after no match */}
              {showModalNoMatchReplace && (
                <div
                  className="modal-overlay"
                  style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    width: '100vw',
                    height: '100vh',
                    backgroundColor: 'rgba(0, 0, 0, 0.5)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: 1000,
                  }}
                >
                  <div
                    className="modal-recapture-content"
                    style={{
                      backgroundColor: '#fff',
                      padding: '2rem',
                      borderRadius: '12px',
                      maxWidth: '500px',
                      width: '90%',
                      textAlign: 'center',
                      boxShadow: '0 2px 16px rgba(0,0,0,0.3)',
                    }}
                  >
                    <div className="modal-recapture-header">
                      <h2
                        style={{ color: '#ffffff', backgroundColor: '#226b68', padding: '10px', borderRadius: '8px' }}
                      >
                        Fingerprint did not match
                      </h2>
                    </div>
                    <div className="modal-recapture-body" style={{ color: '#000000', marginTop: '1rem' }}>
                      <p style={{ fontSize: '18px' }}>
                        Do you want to replace the base fingerprints with the recaptured fingerprints?
                      </p>
                      <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <button
                          style={{
                            cursor: 'pointer',
                            border: 'none',
                            borderRadius: '10px',
                            fontSize: '18px',
                            backgroundColor: 'green',
                            color: '#fff',
                            padding: '0.5rem 1rem',
                          }}
                          onClick={() => handleReplaceBase('Yes')}
                        >
                          YES
                        </button>
                        <button
                          style={{
                            cursor: 'pointer',
                            border: 'none',
                            borderRadius: '10px',
                            fontSize: '18px',
                            backgroundColor: 'red',
                            color: '#fff',
                            padding: '0.5rem 1rem',
                          }}
                          onClick={() => handleReplaceBase('No')}
                        >
                          NO
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Modal for matched fingerprints */}
              {showModalMatch && (
                <div
                  className="modal-overlay"
                  style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    width: '100vw',
                    height: '100vh',
                    backgroundColor: 'rgba(0, 0, 0, 0.5)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: 1000,
                  }}
                >
                  <div
                    className="modal-recapture-content"
                    style={{
                      backgroundColor: '#fff',
                      padding: '2rem',
                      borderRadius: '12px',
                      maxWidth: '500px',
                      width: '90%',
                      textAlign: 'center',
                      boxShadow: '0 2px 16px rgba(0,0,0,0.3)',
                    }}
                  >
                    <div className="modal-recapture-header-2">
                      <h2 style={{ color: '#ffffff', backgroundColor: 'green', padding: '10px', borderRadius: '8px' }}>
                        Fingerprint matched
                      </h2>
                    </div>
                    <div className="modal-recapture-body" style={{ color: '#000000', marginTop: '1rem' }}>
                      <p style={{ fontSize: '18px' }}>{recaptureMessage}</p>
                      <div style={{ marginTop: '1.5rem' }}>
                        <button
                          style={{
                            cursor: 'pointer',
                            border: 'none',
                            borderRadius: '10px',
                            fontSize: '18px',
                            backgroundColor: '#226b68',
                            color: '#fff',
                            padding: '0.5rem 1.5rem',
                          }}
                          onClick={() => setShowModalMatch(false)}
                        >
                          OK
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Modal for unmatched fingerprints saved */}
              {showModalNoMatchSaved && (
                <div
                  className="modal-overlay"
                  style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    width: '100vw',
                    height: '100vh',
                    backgroundColor: 'rgba(0, 0, 0, 0.5)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: 1000,
                  }}
                >
                  <div
                    className="modal-recapture-content"
                    style={{
                      backgroundColor: '#fff',
                      padding: '2rem',
                      borderRadius: '12px',
                      maxWidth: '500px',
                      width: '90%',
                      textAlign: 'center',
                      boxShadow: '0 2px 16px rgba(0,0,0,0.3)',
                    }}
                  >
                    <div className="modal-recapture-header">
                      <h2
                        style={{ color: '#ffffff', backgroundColor: '#ba8b00', padding: '10px', borderRadius: '8px' }}
                      >
                        No match feedback
                      </h2>
                    </div>
                    <div className="modal-recapture-body" style={{ color: '#000000', marginTop: '1rem' }}>
                      <p style={{ fontSize: '18px' }}>{recaptureMessage}</p>
                      <div style={{ marginTop: '1.5rem' }}>
                        <button
                          style={{
                            cursor: 'pointer',
                            border: 'none',
                            borderRadius: '10px',
                            fontSize: '18px',
                            backgroundColor: '#226b68',
                            color: '#fff',
                            padding: '0.5rem 1.5rem',
                          }}
                          onClick={() => setShowModalNoMatchSaved(false)}
                        >
                          OK
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className={styles.rightText}>
          <span className={styles.recaptureCount}>Recapture Count: {recaptureCount}</span>
        </div>
      </div>

      <div className={styles.container}>
        {modal === 'loading' && (
          <div
            className="react-modal-overlay"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100vw',
              height: '100vh',
              backgroundColor: 'rgba(0, 0, 0, 0.4)',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'flex-start', // align to top
              paddingTop: '100px', // space from top
              zIndex: 9999,
            }}
          >
            <div
              className="react-modal-content"
              style={{
                backgroundColor: '#fff',
                padding: '20px',
                borderRadius: '8px',
                boxShadow: '0 4px 10px rgba(0,0,0,0.3)',
              }}
            >
              <img src={loadingGif} alt="Loading" style={{ width: '100px' }} />
            </div>
          </div>
        )}

        <table className={styles.page}>
          <tbody>
            <tr>{renderFingerCells([6, 7, 8, 9, 10])}</tr>
            <tr>{renderFingerCells([1, 2, 3, 4, 5])}</tr>
          </tbody>
        </table>

        <div style={{ marginTop: '1rem' }}>
          <input type="button" value="Reset" onClick={handleReset} />
          <input
            type="button"
            value={hasPreviousCapture ? 'Save Re-capture' : 'Save Base'}
            onClick={hasPreviousCapture ? handleRecaptureSave : handleBaseSave}
            disabled={capturedPrint.length < 6 || showNextRecaptureFlag}
            style={{
              backgroundColor: capturedPrint.length >= 6 && !showNextRecaptureFlag ? '#226b68' : '#bcbfc4',
              color: '#fff',
              cursor: capturedPrint.length >= 6 && !showNextRecaptureFlag ? 'pointer' : 'not-allowed',
              padding: '0.5rem 1rem',
              border: 'none',
              borderRadius: '4px',
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default PatientBiometricDashboard;
