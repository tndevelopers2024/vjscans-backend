const Razorpay = require('razorpay');
const crypto = require('crypto');
const paypal = require('@paypal/checkout-server-sdk');
const Payment = require('../models/Payment');
const User = require('../models/User');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../utils/asyncHandler');

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_SECRET
});

// Initialize PayPal client
const paypalClient = new paypal.core.PayPalHttpClient(
  new paypal.core.LiveEnvironment(
    process.env.PAYPAL_CLIENT_ID,
    process.env.PAYPAL_CLIENT_SECRET
  )
);


// Create Payment Order
exports.createOrder = async (req, res) => {
  try {
    const { amount, hours, gateway = 'paypal' } = req.body; // Default to PayPal since we're only accepting USD

    if (!amount || !hours) {
      return res.status(400).json({ success: false, message: "Amount and hours are required" });
    }

    // Force USD currency for all payments
    const currency = 'USD';

    if (gateway === 'razorpay') {
      // Razorpay doesn't support USD for Indian accounts, so we'll reject it
      return res.status(400).json({ 
        success: false, 
        message: "Only USD payments are accepted. Please use PayPal." 
      });
    }
    else if (gateway === 'paypal') {
      const request = new paypal.orders.OrdersCreateRequest();
      request.prefer("return=representation");
      request.requestBody({
        intent: 'CAPTURE',
        purchase_units: [{
          amount: {
            currency_code: currency,
            value: (amount / 100).toString(), // Convert cents to dollars for PayPal
          },
          description: `Purchase of ${hours} hours`
        }]
      });

      const order = await paypalClient.execute(request);
      return res.status(200).json({ 
        success: true, 
        order: order.result,
        gateway: 'paypal'
      });
    } else {
      return res.status(400).json({ success: false, message: "Invalid payment gateway" });
    }
  } catch (error) {
    console.error("Error creating order:", error);
    res.status(500).json({ success: false, message: error.message || "Failed to create order" });
  }
};

// Verify Payment
exports.verifyPayment = async (req, res) => {
  try {
    const { 
      gateway,
      paypal_order_id,
      amount,
      hours
    } = req.body;

    console.log('🔍 Verifying Payment:', { gateway, ...req.body });

    // Only accept PayPal payments (USD)
    if (gateway !== 'paypal') {
      return res.status(400).json({ success: false, message: 'Only USD payments via PayPal are accepted' });
    }

    // For PayPal, we just capture the order to verify
    const request = new paypal.orders.OrdersCaptureRequest(paypal_order_id);
    request.requestBody({});
    
    const response = await paypalClient.execute(request);
    if (response.result.status !== 'COMPLETED') {
      return res.status(400).json({ success: false, message: 'Payment not completed' });
    }

    // Save payment in DB
    const payment = await Payment.create({
      paypal_order_id,
      amount,
      hoursPurchased: hours,
      gateway,
      currency: 'USD', // Explicitly set currency to USD
      user: req.user.id
    });

    // Add purchased hours to the user
    const safeHours = Number(payment.hoursPurchased) || 0;
if (safeHours > 0) {
  await User.findByIdAndUpdate(req.user.id, { $inc: { Hours: safeHours } });
}


    res.status(200).json({ success: true, payment });

  } catch (error) {
    console.error('❌ Payment verification failed:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || "Payment verification failed" 
    });
  }
};

// GET /api/payment/history
exports.getUserPayments = async (req, res) => {
  try {
    const userId = req.user.id;
    const payments = await Payment.find({ user: userId }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, payments });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch payments" });
  }
};

// Configure file upload settings for purchase orders
const maxFileSize = 100 * 1024 * 1024; // 10MB limit for purchase orders
const allowedFileTypes = ['application/pdf', 'image/jpeg', 'image/png', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
const allowedExtensions = ['.pdf', '.doc', '.docx', '.jpeg', '.jpg', '.png'];

exports.createPurchaseOrder = asyncHandler(async (req, res, next) => {
  let file;
  let filePath;
  let relativePath;

  try {
    const { amount, hours, quotationId } = req.body;

    if (!amount || !hours) {
      return next(new ErrorResponse('Amount and hours are required', 400));
    }

    if (!quotationId) {
      return next(new ErrorResponse('Quotation ID is required', 400));
    }

    // Validate quotation
    const quotation = await Quotation.findById(quotationId);
    if (!quotation) {
      return next(new ErrorResponse('Quotation not found', 404));
    }

    // Check for uploaded file
    if (!req.files || !req.files.file) {
      return next(new ErrorResponse('No purchase order file was uploaded', 400));
    }

    file = req.files.file;

    // Validate file size
    if (file.size > maxFileSize) {
      return next(new ErrorResponse(`Purchase order file exceeds ${maxFileSize / 1024 / 1024}MB limit`, 400));
    }

    // Validate file type
    const fileExtension = path.extname(file.name).toLowerCase();
    if (!allowedExtensions.includes(fileExtension) || !allowedFileTypes.includes(file.mimetype)) {
      return next(new ErrorResponse(
        'Invalid file type. Only PDF, DOC, DOCX, JPEG, JPG, and PNG files are accepted',
        400
      ));
    }

    // Directory structure
    const now = new Date();
    const uploadDir = path.join(
      __dirname,
      '../uploads/purchase_orders',
      `${now.getFullYear()}`,
      `${now.getMonth() + 1}`,
      `${now.getDate()}`
    );

    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const originalName = path.parse(file.name).name;
    const sanitizedName = originalName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const fileName = `${sanitizedName}_${Date.now()}${fileExtension}`;
    filePath = path.join(uploadDir, fileName);
    relativePath = `/uploads/purchase_orders/${now.getFullYear()}/${now.getMonth() + 1}/${now.getDate()}/${fileName}`;

    // Move file
    await file.mv(filePath);

    // Create Payment with USD currency
    const payment = await Payment.create({
      amount,
      hoursPurchased: hours,
      gateway: 'purchase_order',
      currency: 'USD', // Explicitly set currency to USD
      user: req.user.id,
      purchaseOrderFile: relativePath,
      fileType: fileExtension.substring(1).toUpperCase(),
      fileSize: file.size,
      status: 'pending',
      quotation: quotationId
    });

    // Update Quotation with payment ID (if needed)
    quotation.payment = payment._id;
    quotation.poStatus = 'requested'; // optional status update
    await quotation.save();

    res.status(201).json({
      success: true,
      data: payment,
      message: "Purchase order submitted for approval and linked to quotation"
    });

  } catch (err) {
    console.error('Error in createPurchaseOrder:', err);

    if (file && filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    return next(new ErrorResponse('Failed to process purchase order request', 500));
  }
});

exports.payOnly = asyncHandler(async (req, res, next) => {
  try {
    const { gateway, amount, currency = 'USD', quotationId } = req.body;

    if (!gateway || !amount) {
      return next(new ErrorResponse('gateway and amount are required', 400));
    }

    // allow only paypal or razorpay
    if (!['paypal', 'razorpay'].includes(gateway)) {
      return next(new ErrorResponse('Unsupported gateway. Only "paypal" and "razorpay" are allowed', 400));
    }

    let paymentData = {
      user: req.user.id,
      amount: Number(amount),
      currency,
      gateway,
      status: 'pending',
      quotation: quotationId || undefined
    };

    if (gateway === 'paypal') {
      const { paypal_order_id } = req.body;
      if (!paypal_order_id) return next(new ErrorResponse('paypal_order_id is required for PayPal', 400));

      // Capture PayPal order to verify payment
      const captureReq = new paypal.orders.OrdersCaptureRequest(paypal_order_id);
      captureReq.requestBody({});
      const captureResp = await paypalClient.execute(captureReq);

      if (!captureResp || captureResp.result.status !== 'COMPLETED') {
        return next(new ErrorResponse('PayPal payment not completed', 400));
      }

      paymentData.orderId = paypal_order_id;
      paymentData.paymentId = captureResp.result.id || undefined;
      paymentData.status = 'success';
      paymentData.paymentDate = new Date();

    } else if (gateway === 'razorpay') {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return next(new ErrorResponse('razorpay_order_id, razorpay_payment_id and razorpay_signature are required', 400));
      }

      // verify signature: HMAC_SHA256(order_id + "|" + payment_id, key_secret)
      const generated_signature = crypto
        .createHmac('sha256', process.env.RAZORPAY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      if (generated_signature !== razorpay_signature) {
        // save failed attempt for audit
        paymentData.orderId = razorpay_order_id;
        paymentData.paymentId = razorpay_payment_id;
        paymentData.signature = razorpay_signature;
        paymentData.status = 'failed';
        const p = await Payment.create(paymentData);
        return res.status(400).json({ success: false, message: 'Razorpay signature mismatch', payment: p });
      }

      paymentData.orderId = razorpay_order_id;
      paymentData.paymentId = razorpay_payment_id;
      paymentData.signature = razorpay_signature;
      paymentData.status = 'success';
      paymentData.paymentDate = new Date();
    }

    // Create payment record (no Hours increment)
    const payment = await Payment.create(paymentData);

    // Optionally link to quotation object (if provided)
    if (quotationId) {
      const q = await Quotation.findById(quotationId);
      if (q) {
        q.payment = payment._id;
        await q.save();
      }
    }

    return res.status(201).json({
      success: true,
      payment,
      message: 'Payment recorded'
    });

  } catch (err) {
    console.error('Error in payOnly:', err);
    return next(new ErrorResponse(err.message || 'Failed to record payment', 500));
  }
});

// PATCH /api/admin/update-admin-status
// Body: { quotationId, adminStatus, amount?, hours? }
exports.updateAdminPaymentStatus = asyncHandler(async (req, res, next) => {
  try {
    const { quotationId, adminStatus, amount, note } = req.body;

    if (!quotationId || !adminStatus) {
      return next(new ErrorResponse("quotationId and adminStatus are required", 400));
    }

    const validStatuses = ["not_yet_received", "received"];
    if (!validStatuses.includes(adminStatus)) {
      return next(new ErrorResponse("Invalid adminStatus value", 400));
    }

    // Find quotation
    const quotation = await Quotation.findById(quotationId).populate("user");
    if (!quotation) {
      return next(new ErrorResponse("Quotation not found", 404));
    }

    // Find or create admin manual payment record
    let payment = await Payment.findOne({ quotation: quotationId, gateway: "admin_manual" });
    if (!payment) {
      payment = new Payment({ quotation: quotationId, gateway: "admin_manual", user: quotation.user._id });
    }

    // Update payment info
    payment.amount = Number(amount) || payment.amount || 0;
    payment.currency = "USD";
    payment.adminStatus = adminStatus;
    payment.status = adminStatus === "received" ? "success" : "pending";
    payment.paymentDate = new Date();
    payment.adminUpdates.push({
      admin: req.user.id,
      status: adminStatus,
      amount: Number(amount) || 0,
      updatedAt: new Date(),
      note,
    });

    await payment.save();

    // Link payment to quotation
    quotation.payment = payment._id;
    if (adminStatus === "received") {
      quotation.poStatus = "approved";
    }
    await quotation.save();

    return res.status(200).json({
      success: true,
      message: `Admin status updated to ${adminStatus}`,
      payment,
    });
  } catch (err) {
    console.error("Error in updateAdminPaymentStatus:", err);
    return next(new ErrorResponse(err.message || "Failed to update admin status", 500));
  }
});


