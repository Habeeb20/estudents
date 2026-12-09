import { Router } from 'express';
import { protect } from '../middleware/auth.js'; // the middleware you already use to set req.user
import { single } from '../middleware/upload.js';
import * as student from '../controllers/loan.controller.js';
import * as admin from '../controllers/loanAdmin.controller.js';

const requireAdmin = (req, res, next) =>
  req.user?.role === 'admin' ? next() : res.status(403).json({ success: false, message: 'Admins only' });

/* ---------- students: /api/loans ---------- */
export const loanRouter = Router();
loanRouter.get('/public', student.listPublicLoans);
loanRouter.use(protect);

loanRouter.get('/', student.listLoans);
loanRouter.get('/applications', student.listMyApplications);
loanRouter.get('/applications/:id', student.getMyApplication);
loanRouter.patch('/applications/:id', student.updateApplication);
loanRouter.delete('/applications/:id', student.cancelApplication);
loanRouter.put('/applications/:id/documents/:kind', single('file'), student.uploadDocument);
loanRouter.put('/applications/:id/guarantors/:index', single('idCard'), student.saveGuarantor);
loanRouter.put('/applications/:id/agreement', single('signature'), student.signAgreement);
loanRouter.post('/applications/:id/pay', student.startPayment);
loanRouter.post('/applications/:id/pay/verify', student.verifyPayment);
loanRouter.post('/applications/:id/refunds', single('receipt'), student.submitRefund);
loanRouter.post('/:loanId/applications', student.startApplication);

/* ---------- admins: /api/admin/loans ---------- */
export const loanAdminRouter = Router();
loanAdminRouter.use(protect, requireAdmin);

loanAdminRouter.get('/institution-types', admin.listInstitutionTypes);
loanAdminRouter.get('/products', admin.listProducts);
loanAdminRouter.post('/products', admin.createProduct);
loanAdminRouter.patch('/products/:id', admin.updateProduct);

loanAdminRouter.get('/applications', admin.listApplications);
loanAdminRouter.get('/applications/:id', admin.getApplication);
loanAdminRouter.patch('/applications/:id/review', admin.saveReview);
loanAdminRouter.post('/applications/:id/approve', admin.approveApplication);
loanAdminRouter.post('/applications/:id/reject', admin.rejectApplication);
loanAdminRouter.post('/applications/:id/disburse', admin.disburseApplication);

loanAdminRouter.get('/school-records', admin.searchSchools);
loanAdminRouter.get('/refunds', admin.listRefunds);
loanAdminRouter.post('/refunds/:id/approve', admin.approveRefund);
loanAdminRouter.post('/refunds/:id/reject', admin.rejectRefund);






/**
 * @swagger
 * /api/loans/public:
 *   get:
 *     tags: ["Loans - Public"]
 *     summary: List the open loans (no login needed)
 *     description: Only the public terms of each open loan. The repayment account is never included.
 *     security: []
 *     responses:
 *       200:
 *         description: Open loans
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PublicLoansResponse'
 */
// Public: must stay above requireAuth
loanRouter.get('/public', student.listPublicLoans);


/**
 * @swagger
 * /api/loans:
 *   get:
 *     tags: ["Loans - Student"]
 *     summary: List open loans with this student's eligibility
 *     description: >
 *       Returns every open loan with `canApply` and `blockedReason` (period rule and "previous loan must be repaid" rule),
 *       plus the account requirements (profile, NIN, liveness, student ID card) the student must meet first.
 *     responses:
 *       200:
 *         description: Loans and requirements
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/StudentLoansResponse'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
loanRouter.get('/', student.listLoans);

/**
 * @swagger
 * /api/loans/applications:
 *   get:
 *     tags: ["Loans - Student"]
 *     summary: List my loan applications
 *     description: Cancelled applications are left out.
 *     responses:
 *       200:
 *         description: My applications
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApplicationListResponse'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
loanRouter.get('/applications', student.listMyApplications);

/**
 * @swagger
 * /api/loans/applications/{id}:
 *   get:
 *     tags: ["Loans - Student"]
 *     summary: Get one of my applications
 *     description: Includes the checklist and missing items (drafts), the agreement text (drafts), the repayment account (after payout) and my repayments.
 *     parameters:
 *       - $ref: '#/components/parameters/ApplicationId'
 *     responses:
 *       200:
 *         description: The application
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApplicationResponse'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
loanRouter.get('/applications/:id', student.getMyApplication);

/**
 * @swagger
 * /api/loans/applications/{id}:
 *   patch:
 *     tags: ["Loans - Student"]
 *     summary: Update the loan details of a draft
 *     description: >
 *       Sets the institution type (must be one the loan supports), the amount (within the loan's range) and the payout account.
 *       Interest and total are recalculated. Changing the amount clears a signed agreement, so the student signs again.
 *     parameters:
 *       - $ref: '#/components/parameters/ApplicationId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               institutionType: { type: string, example: federal-university }
 *               amount: { type: number, example: 150000 }
 *               payoutAccount:
 *                 $ref: '#/components/schemas/Account'
 *     responses:
 *       200:
 *         description: Updated application
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApplicationResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       409:
 *         $ref: '#/components/responses/Conflict'
 */
loanRouter.patch('/applications/:id', student.updateApplication);

/**
 * @swagger
 * /api/loans/applications/{id}:
 *   delete:
 *     tags: ["Loans - Student"]
 *     summary: Cancel a draft application
 *     description: Only drafts can be cancelled. Uploaded files are deleted from Cloudinary.
 *     parameters:
 *       - $ref: '#/components/parameters/ApplicationId'
 *     responses:
 *       200:
 *         description: Cancelled
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       409:
 *         $ref: '#/components/responses/Conflict'
 */
loanRouter.delete('/applications/:id', student.cancelApplication);

/**
 * @swagger
 * /api/loans/applications/{id}/documents/{kind}:
 *   put:
 *     tags: ["Loans - Student"]
 *     summary: Upload a document to a draft
 *     description: >
 *       JPG, PNG, WebP or PDF, up to 6MB. The file goes to the backend, then to Cloudinary as a private asset,
 *       and only the Cloudinary link is saved. Uploading again replaces the old file.
 *       `cgpaResult` is only accepted for second year and above.
 *     parameters:
 *       - $ref: '#/components/parameters/ApplicationId'
 *       - in: path
 *         name: kind
 *         required: true
 *         schema:
 *           type: string
 *           enum: [schoolId, jambResult, admissionLetter, cgpaResult]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [file]
 *             properties:
 *               file: { type: string, format: binary }
 *     responses:
 *       200:
 *         description: Updated application
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApplicationResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       409:
 *         $ref: '#/components/responses/Conflict'
 */
loanRouter.put('/applications/:id/documents/:kind', single('file'), student.uploadDocument);

/**
 * @swagger
 * /api/loans/applications/{id}/guarantors/{index}:
 *   put:
 *     tags: ["Loans - Student"]
 *     summary: Save a guarantor (0 or 1) with their ID card
 *     description: >
 *       The two guarantors need different phone numbers and the student cannot be their own guarantor.
 *       The ID card is required the first time and optional when only editing details.
 *     parameters:
 *       - $ref: '#/components/parameters/ApplicationId'
 *       - in: path
 *         name: index
 *         required: true
 *         schema: { type: integer, enum: [0, 1] }
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [fullName, phone, relationship, address, idType]
 *             properties:
 *               fullName: { type: string }
 *               phone: { type: string, example: '08012345678' }
 *               email: { type: string }
 *               relationship: { type: string, example: Uncle }
 *               address: { type: string }
 *               occupation: { type: string }
 *               idType: { type: string, enum: [nin, voters_card, drivers_license, passport, other] }
 *               idCard: { type: string, format: binary }
 *     responses:
 *       200:
 *         description: Updated application
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApplicationResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       409:
 *         $ref: '#/components/responses/Conflict'
 */
loanRouter.put('/applications/:id/guarantors/:index', single('idCard'), student.saveGuarantor);

/**
 * @swagger
 * /api/loans/applications/{id}/agreement:
 *   put:
 *     tags: ["Loans - Student"]
 *     summary: Sign the loan agreement
 *     description: >
 *       The student ticks accept, types their full name exactly as on their account and uploads a drawn signature image.
 *       Loan details (institution type and payout account) must be saved first.
 *     parameters:
 *       - $ref: '#/components/parameters/ApplicationId'
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [signedName, accepted, signature]
 *             properties:
 *               signedName: { type: string }
 *               accepted: { type: string, enum: ['true'] }
 *               signature: { type: string, format: binary }
 *     responses:
 *       200:
 *         description: Updated application
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApplicationResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       409:
 *         $ref: '#/components/responses/Conflict'
 */
loanRouter.put('/applications/:id/agreement', single('signature'), student.signAgreement);

/**
 * @swagger
 * /api/loans/applications/{id}/pay:
 *   post:
 *     tags: ["Loans - Student"]
 *     summary: Start the application fee payment (Paystack)
 *     description: >
 *       Every section must be complete. Returns a Paystack `accessCode` to open with `resumeTransaction()`.
 *       Responds 400 with a `missing` list if sections are incomplete, and 403 with `requirements` if the account no longer qualifies.
 *     parameters:
 *       - $ref: '#/components/parameters/ApplicationId'
 *     responses:
 *       200:
 *         description: Payment started
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PaymentInitResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       409:
 *         $ref: '#/components/responses/Conflict'
 */
loanRouter.post('/applications/:id/pay', student.startPayment);

/**
 * @swagger
 * /api/loans/applications/{id}/pay/verify:
 *   post:
 *     tags: ["Loans - Student"]
 *     summary: Confirm the application fee and submit the application
 *     description: >
 *       Checks the payment with Paystack (amount and currency included). When it succeeds the application moves from
 *       `draft` to `submitted`. Safe to call more than once.
 *     parameters:
 *       - $ref: '#/components/parameters/ApplicationId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [reference]
 *             properties:
 *               reference: { type: string, example: LOANFEE-1789000000000-AB12CD }
 *     responses:
 *       200:
 *         description: Current application (status `submitted` once paid)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApplicationResponse'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       409:
 *         $ref: '#/components/responses/Conflict'
 */
loanRouter.post('/applications/:id/pay/verify', student.verifyPayment);

/**
 * @swagger
 * /api/loans/applications/{id}/refunds:
 *   post:
 *     tags: ["Loans - Student"]
 *     summary: Submit a repayment with its receipt
 *     description: >
 *       Only for a paid-out loan. The amount cannot exceed what is still owing minus repayments already waiting for approval.
 *       The receipt (JPG, PNG, WebP or PDF, up to 6MB) goes to Cloudinary. An admin approves or rejects it.
 *     parameters:
 *       - $ref: '#/components/parameters/ApplicationId'
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [amount, paidAt, bankName, reference, receipt]
 *             properties:
 *               amount: { type: number, example: 50000 }
 *               paidAt: { type: string, format: date, example: '2026-12-09' }
 *               bankName: { type: string, description: The bank the student paid from }
 *               reference: { type: string, description: Transaction reference on the receipt }
 *               note: { type: string }
 *               receipt: { type: string, format: binary }
 *     responses:
 *       200:
 *         description: Application with the new repayment listed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApplicationResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       409:
 *         $ref: '#/components/responses/Conflict'
 */
loanRouter.post('/applications/:id/refunds', single('receipt'), student.submitRefund);

/**
 * @swagger
 * /api/loans/{loanId}/applications:
 *   post:
 *     tags: ["Loans - Student"]
 *     summary: Start an application for a loan
 *     description: >
 *       Needs a complete profile, a verified NIN, a passed liveness check and an active student card (403 with `requirements` otherwise).
 *       Enforces the access period (once per semester, year or session) and the "previous loan must be repaid" rule (409).
 *       Returns the existing draft if one is already open.
 *     parameters:
 *       - in: path
 *         name: loanId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: The draft application
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApplicationResponse'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       409:
 *         $ref: '#/components/responses/Conflict'
 */
loanRouter.post('/:loanId/applications', student.startApplication);

/* ================================================================== */
/* Admin routes: /api/admin/loans                                      */
/* ================================================================== */


/**
 * @swagger
 * /api/admin/loans/institution-types:
 *   get:
 *     tags: ["Loans - Admin"]
 *     summary: Types of higher institution with typical yearly fee ranges
 *     description: The list admins pick from when creating a loan. The ranges are approximate planning figures kept in `data/nigerianInstitutionFees.js`.
 *     responses:
 *       200:
 *         description: Institution types
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/InstitutionTypesResponse'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
loanAdminRouter.get('/institution-types', admin.listInstitutionTypes);

/**
 * @swagger
 * /api/admin/loans/products:
 *   get:
 *     tags: ["Loans - Admin"]
 *     summary: List all loans (open and paused)
 *     responses:
 *       200:
 *         description: Loans
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProductsResponse'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
loanAdminRouter.get('/products', admin.listProducts);

/**
 * @swagger
 * /api/admin/loans/products:
 *   post:
 *     tags: ["Loans - Admin"]
 *     summary: Create a loan
 *     description: Sets the institution types, amount range, interest, access period, previous-loan rule, repayment period, application fee and repayment account.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoanProductInput'
 *     responses:
 *       200:
 *         description: The new loan
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProductResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
loanAdminRouter.post('/products', admin.createProduct);

/**
 * @swagger
 * /api/admin/loans/products/{id}:
 *   patch:
 *     tags: ["Loans - Admin"]
 *     summary: Update a loan (send the full form)
 *     description: Changes only affect new applications. Existing applications keep the terms they started with.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoanProductInput'
 *     responses:
 *       200:
 *         description: The updated loan
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProductResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
loanAdminRouter.patch('/products/:id', admin.updateProduct);

/**
 * @swagger
 * /api/admin/loans/applications:
 *   get:
 *     tags: ["Loans - Admin"]
 *     summary: List loan applications
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [draft, submitted, approved, rejected, disbursed, repaid, cancelled] }
 *       - in: query
 *         name: q
 *         description: Search by student name, email or matric number
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *     responses:
 *       200:
 *         description: A page of applications (20 per page)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AdminApplicationListResponse'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
loanAdminRouter.get('/applications', admin.listApplications);

/**
 * @swagger
 * /api/admin/loans/applications/{id}:
 *   get:
 *     tags: ["Loans - Admin"]
 *     summary: Full details of an application
 *     description: >
 *       The application with all documents, guarantors and agreement, plus the student's profile, NIN verification (masked),
 *       liveness result and student ID card.
 *     parameters:
 *       - $ref: '#/components/parameters/ApplicationId'
 *     responses:
 *       200:
 *         description: Application detail
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AdminApplicationDetailResponse'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
loanAdminRouter.get('/applications/:id', admin.getApplication);

/**
 * @swagger
 * /api/admin/loans/applications/{id}/review:
 *   patch:
 *     tags: ["Loans - Admin"]
 *     summary: Save document checks and the school confirmation
 *     description: Only for `submitted` or `approved` applications. The school check must be `confirmed` before an application can be approved.
 *     parameters:
 *       - $ref: '#/components/parameters/ApplicationId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               docChecks:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     key: { type: string, enum: [schoolId, jambResult, admissionLetter, cgpaResult, guarantor1, guarantor2, agreement] }
 *                     verified: { type: boolean }
 *                     note: { type: string }
 *               schoolCheck:
 *                 type: object
 *                 properties:
 *                   status: { type: string, enum: [pending, confirmed, not_found] }
 *                   source: { type: string, example: School portal }
 *                   note: { type: string }
 *     responses:
 *       200:
 *         description: Updated application
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApplicationResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       409:
 *         $ref: '#/components/responses/Conflict'
 */
loanAdminRouter.patch('/applications/:id/review', admin.saveReview);

/**
 * @swagger
 * /api/admin/loans/applications/{id}/approve:
 *   post:
 *     tags: ["Loans - Admin"]
 *     summary: Approve a submitted application
 *     description: Requires the school check to be saved as `confirmed`.
 *     parameters:
 *       - $ref: '#/components/parameters/ApplicationId'
 *     responses:
 *       200:
 *         description: Approved
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApplicationResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       409:
 *         $ref: '#/components/responses/Conflict'
 */
loanAdminRouter.post('/applications/:id/approve', admin.approveApplication);

/**
 * @swagger
 * /api/admin/loans/applications/{id}/reject:
 *   post:
 *     tags: ["Loans - Admin"]
 *     summary: Reject an application
 *     parameters:
 *       - $ref: '#/components/parameters/ApplicationId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [reason]
 *             properties:
 *               reason: { type: string, description: Shown to the student, example: The admission letter is not readable }
 *     responses:
 *       200:
 *         description: Rejected
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApplicationResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       409:
 *         $ref: '#/components/responses/Conflict'
 */
loanAdminRouter.post('/applications/:id/reject', admin.rejectApplication);

/**
 * @swagger
 * /api/admin/loans/applications/{id}/disburse:
 *   post:
 *     tags: ["Loans - Admin"]
 *     summary: Record the payout of an approved loan
 *     description: >
 *       Records a payout you have already made. This API does not move money. The repayment due date starts now
 *       (loan's repayment months after this moment).
 *     parameters:
 *       - $ref: '#/components/parameters/ApplicationId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [reference]
 *             properties:
 *               reference: { type: string, example: TRF-20261209-001 }
 *               note: { type: string }
 *     responses:
 *       200:
 *         description: Disbursement recorded
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApplicationResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       409:
 *         $ref: '#/components/responses/Conflict'
 */
loanAdminRouter.post('/applications/:id/disburse', admin.disburseApplication);

/**
 * @swagger
 * /api/admin/loans/school-records:
 *   get:
 *     tags: ["Loans - Admin"]
 *     summary: Search a school-records provider for a student
 *     description: >
 *       Calls the provider set in `SCHOOL_RECORDS_API_URL`. When none is configured, `configured` is false and the admin
 *       confirms the school manually from the documents.
 *     parameters:
 *       - in: query
 *         name: name
 *         schema: { type: string }
 *       - in: query
 *         name: institution
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Matching students
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SchoolRecordsResponse'
 *       502:
 *         description: The school-records service is unavailable
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
loanAdminRouter.get('/school-records', admin.searchSchools);

/**
 * @swagger
 * /api/admin/loans/refunds:
 *   get:
 *     tags: ["Loans - Admin"]
 *     summary: List repayments submitted by students
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, approved, rejected] }
 *     responses:
 *       200:
 *         description: Repayments with receipts (latest 100)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RefundsResponse'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
loanAdminRouter.get('/refunds', admin.listRefunds);

/**
 * @swagger
 * /api/admin/loans/refunds/{id}/approve:
 *   post:
 *     tags: ["Loans - Admin"]
 *     summary: Approve a repayment
 *     description: Adds the amount to what the student has repaid. The loan becomes `repaid` once the full amount is covered.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Approved, with the loan's new status
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RefundActionResponse'
 *       409:
 *         $ref: '#/components/responses/Conflict'
 */
loanAdminRouter.post('/refunds/:id/approve', admin.approveRefund);

/**
 * @swagger
 * /api/admin/loans/refunds/{id}/reject:
 *   post:
 *     tags: ["Loans - Admin"]
 *     summary: Reject a repayment
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [reason]
 *             properties:
 *               reason: { type: string, description: Shown to the student }
 *     responses:
 *       200:
 *         description: Rejected
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RefundActionResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       409:
 *         $ref: '#/components/responses/Conflict'
 */
loanAdminRouter.post('/refunds/:id/reject', admin.rejectRefund);




























