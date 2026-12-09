export const AGREEMENT_VERSION = '1.0';

const naira = (value) => `₦${Number(value || 0).toLocaleString('en-NG')}`;

export function buildAgreement({ studentName, loanName, amount, interestAmount, totalRepayable, repaymentMonths }) {
  const lender = process.env.LENDER_NAME || 'the Lender';
  return [
    'STUDENT LOAN AGREEMENT',
    `This agreement is made between ${lender} ("the Lender") and ${studentName} ("the Borrower") for the "${loanName}" loan.`,
    `1. Loan. The Lender will pay the Borrower ${naira(amount)}, to be used for the Borrower's school fees and related education costs.`,
    `2. Repayment. The Borrower will repay ${naira(totalRepayable)} (the loan plus ${naira(interestAmount)} interest) within ${repaymentMonths} month(s) after the loan is paid out, into the account the Lender provides, and will upload proof of every payment on the platform.`,
    '3. Guarantors. The Borrower has named two guarantors who know the Borrower and agree to be contacted if a repayment is missed.',
    '4. Accurate information. The Borrower confirms that every detail and document submitted is true, and understands that false information can lead to rejection or cancellation of the loan and recovery action.',
    "5. Verification. The Borrower allows the Lender to verify the submitted documents and details with the Borrower's school, the guarantors and identity databases.",
    "6. Missed payments. If the loan is not repaid on time, the Lender may contact the Borrower and the guarantors and take the lawful recovery steps described in the Lender's policies.",
    "7. Electronic signature. Typing the Borrower's name and drawing a signature has the same effect as signing on paper.",
  ].join('\n\n');
}