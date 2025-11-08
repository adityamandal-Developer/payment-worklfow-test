import React, { useState } from 'react';
import axios from 'axios';
import './index.css'

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const App = () => {
  const [backend_Url, setBackend_Url] = useState(null);
  const [transactionId, setTransactionId] = useState('');
  const [email, setEmail] = useState('abcd@gmail.com');
  const [contact, setContact] = useState('738974389749');
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [razorpay_key, setRazorpay_key] = useState(null);
  const [results, setResults] = useState({
    createPayment: null,
    razorpayPayment: null,
    verifyPayment: null,
    orderDetails: null
  });

  const steps = [
    'Create Order',
    'Complete Payment',
    'Verify Payment',
    'Get Order Details'
  ];

  const generateTransactionId = () => {
    const newId = 'txn_' + Math.random().toString(36).substr(2, 9);
    setTransactionId(newId);
    return newId;
  };

  const createPaymentOrder = async () => {
    if (results.createPayment?.success) {
      return results.createPayment.data;
    }

    setLoading(true);
    const txnId = transactionId || generateTransactionId();

    try {
      const response = await axios.post(`${backend_Url}/payments/create`, {
        transaction_id: txnId,
        email: email,
        contact: contact
      });

      setResults(prev => ({
        ...prev,
        createPayment: { success: true, data: response.data }
      }));
      setCurrentStep(1);
      return response.data;

    } catch (error) {
      setResults(prev => ({
        ...prev,
        createPayment: {
          success: false,
          error: error.response?.data?.message || error.message
        }
      }));
      return null;
    } finally {
      setLoading(false);
    }
  };

  const openRazorpayCheckout = async (orderData) => {
    const razorpayLoaded = await loadRazorpayScript();
    if (!razorpayLoaded) {
      alert('Razorpay SDK failed to load. Are you online?');
      return;
    }

    console.log("razorpay_key", razorpay_key)
    if (!razorpay_key) {
      alert("Please put valid razorpay key id")
    }
    const options = {
      key: razorpay_key,
      amount: orderData.amount,
      currency: orderData.currency || 'INR',
      name: 'Test Company',
      description: 'Test Transaction',
      order_id: orderData.order_id,
      handler: async function (response) {
        setResults(prev => ({
          ...prev,
          razorpayPayment: {
            success: true,
            data: response
          }
        }));
        setCurrentStep(2);
        await verifyPayment(response);
      },
      prefill: {
        name: 'Test User',
        email: email,
        contact: contact
      },
      notes: {
        transaction_id: transactionId
      },
      theme: {
        color: '#3399cc'
      }
    };

    const razorpay = new window.Razorpay(options);
    razorpay.open();

    razorpay.on('payment.failed', function (response) {
      setResults(prev => ({
        ...prev,
        razorpayPayment: {
          success: false,
          error: response.error
        }
      }));
      alert(`Payment Failed: ${response.error.description}`);
    });
  };

  const verifyPayment = async (razorpayResponse) => {
    if (!razorpayResponse) {
      alert('No payment response available');
      return;
    }

    setLoading(true);
    console.info("razorpayResponse---->", razorpayResponse)
    try {
      const response = await axios.post(`${backend_Url}/payments/verify`, {
        razorpay_payment_id: razorpayResponse.razorpay_payment_id,
        razorpay_order_id: razorpayResponse.razorpay_order_id,
        razorpay_signature: razorpayResponse.razorpay_signature
      });

      setResults(prev => ({
        ...prev,
        verifyPayment: { success: true, data: response.data }
      }));
      setCurrentStep(3);

    } catch (error) {
      setResults(prev => ({
        ...prev,
        verifyPayment: {
          success: false,
          error: error.response?.data?.message || error.message
        }
      }));
    } finally {
      setLoading(false);
    }
  };

  const getOrderDetails = async () => {
    if (!transactionId) {
      alert('No transaction ID available');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.get(`${backend_Url}/entryPass/getOrderDetails/${transactionId}`);

      setResults(prev => ({
        ...prev,
        orderDetails: { success: true, data: response.data }
      }));

    } catch (error) {
      setResults(prev => ({
        ...prev,
        orderDetails: {
          success: false,
          error: error.response?.data?.message || error.message
        }
      }));
    } finally {
      setLoading(false);
    }
  };

  const startPaymentFlow = async () => {
    if (!backend_Url) {
      alert("Need backend url")
    }
    if (!razorpay_key) {
      alert("Need razorpay key")
    }
    const orderData = await createPaymentOrder();
    if (orderData && orderData.order_id) {
      await openRazorpayCheckout(orderData);
    }
  };

  const openCheckoutWithExistingOrder = async () => {
    if (results.createPayment?.success) {
      await openRazorpayCheckout(results.createPayment.data);
    } else {
      alert('Please create a payment order first');
    }
  };

  const resetFlow = () => {
    setTransactionId('');
    setCurrentStep(0);
    setResults({
      createPayment: null,
      razorpayPayment: null,
      verifyPayment: null,
      orderDetails: null
    });
  };

  return (
    <div className="app">
      <div className="container">
        <div className="source-card">
          <div className="source-card-header">
            <h2>Source Code</h2>
          </div>

          <button
            className="source-btn-light"
            onClick={() =>
              window.open('https://github.com/adityamandal-Developer/payment-worklfow-test', '_blank')
            }
          >
            <svg
              className="github-mark"
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="currentColor"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M12 0.297C5.37 0.297 0 5.667 0 12.297c0 5.292 3.438 9.785 8.205 11.366.6.111.82-.261.82-.58 0-.287-.011-1.244-.017-2.25-3.338.726-4.042-1.61-4.042-1.61-.546-1.389-1.333-1.76-1.333-1.76-1.089-.745.083-.73.083-.73 1.205.085 1.84 1.238 1.84 1.238 1.07 1.835 2.809 1.305 3.495.998.108-.775.418-1.305.76-1.605-2.665-.305-5.466-1.333-5.466-5.931 0-1.309.468-2.381 1.235-3.221-.123-.304-.536-1.53.118-3.184 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.656 1.654.243 2.88.12 3.184.77.84 1.233 1.912 1.233 3.221 0 4.61-2.807 5.624-5.48 5.92.43.371.814 1.102.814 2.222 0 1.604-.015 2.896-.015 3.292 0 .322.216.697.825.579C20.565 22.078 24 17.588 24 12.297 24 5.667 18.63.297 12 .297z" />
            </svg>
            View Source on GitHub
          </button>
        </div>

        <h1>Razorpay Payment Flow Tester</h1>
        <p>Complete actual payments to test webhook integration</p>

        <div className="steps">
          {steps.map((step, index) => (
            <div key={index} className={`step ${index <= currentStep ? 'active' : ''}`}>
              <div className="step-number">{index + 1}</div>
              <div className="step-label">{step}</div>
            </div>
          ))}
        </div>

        <div className="form-section">
          <h2>Payment Information</h2>
          <div className="input-group">
            <label>Transaction ID:</label>
            <input
              type="text"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              placeholder="Click generate or leave empty for auto-generation"
            />
            <button
              onClick={() => generateTransactionId()}
              className="secondary"
            >
              Generate ID
            </button>
          </div>

          <div className="input-group">
            <label>Email:</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label>Contact:</label>
            <input
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
            />
          </div>
        </div>

        <div className="form-section">
          <h2>CONFIGS</h2>
          <div className="input-group">
            <label>set razorpay key --- it does not get saved</label>
            <input
              type="text"
              value={razorpay_key}
              onChange={(e) => setRazorpay_key(e.target.value)}
              placeholder="Your RAZORPAY_KEY_ID"
            />
          </div>
          <div className="input-group">
            <label>backend URL</label>
            <input
              type="text"
              value={backend_Url}
              onChange={(e) => setBackend_Url(e.target.value)}
              placeholder="http://localhost:3001"
            />
          </div>
        </div>

        <div className="button-group">
          <button
            onClick={startPaymentFlow}
            disabled={loading}
            className="primary full-width"
          >
            {loading ? 'Processing...' : 'Start Payment Flow'}
          </button>

          <div className="step-buttons">
            <button
              onClick={createPaymentOrder}
              disabled={loading || results.createPayment?.success}
              className="secondary"
            >
              Step 1: Create Order Only
            </button>

            <button
              onClick={openCheckoutWithExistingOrder}
              disabled={loading || !results.createPayment?.success}
              className="secondary"
            >
              Step 2: Open Checkout
            </button>

            <button
              onClick={getOrderDetails}
              disabled={loading || !transactionId}
              className="secondary"
            >
              Step 4: Get Details
            </button>
          </div>

          <button onClick={resetFlow} className="outline">
            Reset Flow
          </button>
        </div>

        <div className="results-section">
          <h2>Payment Flow Results</h2>
          <div className="result-card">
            <h3>Step 1: Create Payment Order</h3>
            {results.createPayment ? (
              results.createPayment.success ? (
                <div className="success">
                  <p>Order created! Click "Open Checkout" to proceed with payment.</p>
                  <pre>{JSON.stringify(results.createPayment.data, null, 2)}</pre>
                </div>
              ) : (
                <div className="error">
                  Error: {results.createPayment.error}
                </div>
              )
            ) : (
              <div className="pending">Not executed yet</div>
            )}
          </div>

          <div className="result-card">
            <h3>Step 2: Razorpay Payment</h3>
            {results.razorpayPayment ? (
              results.razorpayPayment.success ? (
                <div className="success">
                  <p>Payment completed successfully!</p>
                  <pre>{JSON.stringify(results.razorpayPayment.data, null, 2)}</pre>
                </div>
              ) : (
                <div className="error">
                  ❌ Payment failed: {results.razorpayPayment.error?.description || 'Unknown error'}
                </div>
              )
            ) : (
              <div className="pending">
                {results.createPayment?.success
                  ? "Ready - Click 'Open Checkout' to start payment"
                  : "Waiting for order creation"}
              </div>
            )}
          </div>

          <div className="result-card">
            <h3>Step 3: Verify Payment</h3>
            {results.verifyPayment ? (
              results.verifyPayment.success ? (
                <div className="success">
                  <pre>{JSON.stringify(results.verifyPayment.data, null, 2)}</pre>
                </div>
              ) : (
                <div className="error">
                  Error: {results.verifyPayment.error}
                </div>
              )
            ) : (
              <div className="pending">
                {results.razorpayPayment?.success
                  ? "Verification in progress..."
                  : "Waiting for payment completion"}
              </div>
            )}
          </div>

          <div className="result-card">
            <h3>Step 4: Order Details</h3>
            {results.orderDetails ? (
              results.orderDetails.success ? (
                <div className="success">
                  <pre>{JSON.stringify(results.orderDetails.data, null, 2)}</pre>
                </div>
              ) : (
                <div className="error">
                  Error: {results.orderDetails.error}
                </div>
              )
            ) : (
              <div className="pending">
                {results.verifyPayment?.success
                  ? "Ready - Click 'Get Details' to fetch order information"
                  : "Waiting for payment verification"}
              </div>
            )}
          </div>
        </div>
        <div className="webhook-info">
          <h3>🔔 Webhook Testing</h3>
          <p>
            After completing a successful payment through Razorpay, your backend should receive
            a webhook callback. Check your backend logs for webhook activity.
          </p>
          <p>
            <strong>Expected flow:</strong><br />
            Frontend Payment → Razorpay → Webhook to Backend → Backend processes payment
          </p>
        </div>
      </div>
    </div>
  );
};

export default App;