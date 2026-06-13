import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { 
  CreditCard, 
  HelpCircle, 
  CheckCircle, 
  Download, 
  Printer, 
  Clock, 
  ShieldCheck, 
  AlertTriangle,
  AlertCircle,
  Receipt,
  Plus
} from 'lucide-react';

interface Fee {
  _id: string;
  title: string;
  amount: number;
  dueDate: string;
  desc?: string;
  payments: {
    student_id: string;
    student_name: string;
    pay_date: string;
    transaction_id: string;
  }[];
}

const Fees: React.FC = () => {
  const { profile } = useAuth();
  const [fees, setFees] = useState<Fee[]>([]);

  const getSafeSession = () => {
    try {
      const sessionRaw = localStorage.getItem('sistec_session');
      if (sessionRaw && sessionRaw !== 'undefined') {
        return JSON.parse(sessionRaw);
      }
    } catch (e) {
      console.error('Error parsing session:', e);
    }
    return null;
  };
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Checkout modal state
  const [checkoutFee, setCheckoutFee] = useState<Fee | null>(null);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Administrative new invoice state
  const [showAddInvoice, setShowAddInvoice] = useState(false);
  const [invoiceTitle, setInvoiceTitle] = useState('');
  const [invoiceAmount, setInvoiceAmount] = useState('');
  const [invoiceDueDate, setInvoiceDueDate] = useState('');
  const [invoiceDesc, setInvoiceDesc] = useState('');

  // Selected fee for printable receipt drawer
  const [receiptFee, setReceiptFee] = useState<Fee | null>(null);

  const fetchFees = async () => {
    try {
      const response = await fetch('/api/fees');
      if (!response.ok) throw new Error('Failed to query dues statement from financial records');
      const data = await response.json();
      setFees(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFees();
  }, []);

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceTitle || !invoiceAmount || !invoiceDueDate) {
      alert('Please fill out general financial fields.');
      return;
    }

    try {
      const session = getSafeSession();
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (session?.access_token) headers['Authorization'] = session.access_token;

      const res = await fetch('/api/fees', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: invoiceTitle,
          amount: parseFloat(invoiceAmount) || 0,
          dueDate: invoiceDueDate,
          desc: invoiceDesc
        })
      });

      if (!res.ok) throw new Error('Could not record new invoice line.');

      setInvoiceTitle('');
      setInvoiceAmount('');
      setInvoiceDueDate('');
      setInvoiceDesc('');
      setShowAddInvoice(false);
      fetchFees();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleMockPaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutFee) return;

    if (cardNumber.length < 16 || cardExpiry.length < 4 || cardCvv.length < 3) {
      alert('Please fill out card details completely.');
      return;
    }

    setIsProcessing(true);

    // Simulate verification
    setTimeout(async () => {
      try {
        const session = getSafeSession();
        const headers: HeadersInit = { 'Content-Type': 'application/json' };
        if (session?.access_token) headers['Authorization'] = session.access_token;

        const res = await fetch(`/api/fees/${checkoutFee._id}/pay`, {
          method: 'POST',
          headers
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Card payment rejection authorization code 404.');

        alert(`Payment successful! Receipt generated and recorded under transaction archives.`);
        setCheckoutFee(null);
        setCardNumber('');
        setCardExpiry('');
        setCardCvv('');
        fetchFees();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setIsProcessing(false);
      }
    }, 1500);
  };

  const currentStudentId = profile?.id || 'mock-student-id-1';

  // Calculate cumulative balances
  const dueTotal = fees
    .filter(f => !f.payments?.some(p => p.student_id === currentStudentId))
    .reduce((sum, f) => sum + f.amount, 0);

  const handlePrintReceipt = (fee: Fee) => {
    setReceiptFee(fee);
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Title */}
      <section className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Fees & Ledger Statement</h2>
          <p className="text-xs text-slate-500 font-medium font-sans">View semester balances, invoices, and authorize mock card checkouts</p>
        </div>
        {profile?.role !== 'student' && !checkoutFee && (
          <button
            onClick={() => setShowAddInvoice(!showAddInvoice)}
            className="flex items-center gap-1 bg-emerald-600 px-4 py-2 rounded-xl text-xs font-bold text-white transition-all active:scale-95 shadow-sm"
          >
            {showAddInvoice ? 'View Statement' : <><Plus size={16} /> New Due Invoicing</>}
          </button>
        )}
      </section>

      {error && (
        <div className="bg-red-50 text-red-600 p-3 rounded-xl border border-red-100 flex items-center gap-2 text-xs">
          <AlertCircle size={14} />
          {error}
        </div>
      )}

      {/* QUICK SUMMARY BALANCE CARD */}
      {profile?.role === 'student' && !checkoutFee && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm flex items-center gap-4">
            <div className={`h-12 w-12 rounded-2xl flex items-center justify-center text-white ${dueTotal > 0 ? 'bg-amber-500 shadow-md shadow-amber-200' : 'bg-emerald-600 shadow-md shadow-emerald-200'}`}>
              <Clock size={22} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Pending Balance</p>
              <h3 className="text-xl font-black text-slate-800">₹{dueTotal.toLocaleString()}</h3>
            </div>
          </div>

          <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <CheckCircle size={22} className="text-emerald-600" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Completed Transactions</p>
              <h3 className="text-xl font-black text-slate-800">
                {fees.filter(f => f.payments?.some(p => p.student_id === currentStudentId)).length} Paid
              </h3>
            </div>
          </div>

          <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-800 flex items-center justify-center">
              <ShieldCheck size={22} className="text-slate-500" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Digital Compliance</p>
              <h3 className="text-sm font-bold text-emerald-600 mt-1">100% Secured Vault</h3>
            </div>
          </div>
        </section>
      )}

      {/* CREATE NEW INVOICE OVERLAY (TEACHER/ADMIN ONLY) */}
      <AnimatePresence>
        {showAddInvoice && (
          <motion.form 
            onSubmit={handleCreateInvoice}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-white border border-slate-150 p-6 rounded-3xl space-y-4 shadow-sm overflow-hidden"
          >
            <div className="border-b border-slate-100 pb-2">
              <h4 className="text-sm font-bold text-slate-800">Generate Student Charge Sheet</h4>
              <p className="text-[10px] text-slate-400">Generate mandatory billing invoices for tuition, library fines, or semester registries.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Invoice Title</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Semester 6 Tuition Fees"
                  value={invoiceTitle} 
                  onChange={(e) => setInvoiceTitle(e.target.value)}
                  className="w-full text-xs font-medium p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:bg-white focus:border-emerald-600"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Amount (INR)</label>
                <input 
                  type="number" 
                  required
                  placeholder="e.g. 45000"
                  value={invoiceAmount} 
                  onChange={(e) => setInvoiceAmount(e.target.value)}
                  className="w-full text-xs font-medium p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:bg-white focus:border-emerald-600"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Due Expiry Date</label>
                <input 
                  type="date" 
                  required
                  value={invoiceDueDate} 
                  onChange={(e) => setInvoiceDueDate(e.target.value)}
                  className="w-full text-xs font-medium p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:bg-white focus:border-emerald-600"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Short Explanation Description</label>
              <textarea 
                placeholder="Brief statement about payment split, deadlines, and RGPV bank details..."
                value={invoiceDesc} 
                onChange={(e) => setInvoiceDesc(e.target.value)}
                className="w-full text-xs font-medium p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:bg-white focus:border-emerald-600 h-20"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-50">
              <button 
                type="button" 
                onClick={() => setShowAddInvoice(false)}
                className="text-xs font-bold text-slate-400 hover:text-slate-600 px-4 py-2"
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-700 font-bold px-5 py-2.5 rounded-xl text-xs text-white transition shadow-sm"
              >
                Issue Invoice Dues
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEDGER DETAILS CARD LIST (STUDENT VIEW vs INVOICES INDEX) */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Fees Ledger Line Items</h3>
          
          {loading ? (
            <div className="text-center py-12 text-xs text-slate-400">Piped to financial registrar ledger...</div>
          ) : fees.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-3xl bg-slate-50/50">
              <Receipt size={40} className="mx-auto text-slate-300 mb-2" />
              <p className="text-xs font-bold text-slate-500">Your accounts are currently clear.</p>
              <p className="text-[10px] text-slate-400 mt-1">Excellent administrative compliance.</p>
            </div>
          ) : (
            fees.map((f) => {
              const paymentDetails = f.payments?.find(p => p.student_id === currentStudentId);
              const isPaid = !!paymentDetails;

              return (
                <div 
                  key={f._id}
                  className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4 hover:shadow-md transition relative overflow-hidden"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-bold text-slate-800">{f.title}</h4>
                      {f.desc && <p className="text-[10px] text-slate-450 mt-1">{f.desc}</p>}
                    </div>
                    <div className="text-right">
                      <p className="text-base font-black text-slate-800">₹{f.amount.toLocaleString()}</p>
                      <p className="text-[8px] font-bold text-slate-400 uppercase font-mono mt-0.5">INVOICE_BILL</p>
                    </div>
                  </div>

                  <div className="border-t border-slate-50 pt-4 flex items-center justify-between text-[11px] font-semibold text-slate-450">
                    <p className="flex items-center gap-1.5">
                      <Clock size={13} className="text-slate-300" />
                      Due Date: <span className="text-slate-600">{f.dueDate}</span>
                    </p>
                    {isPaid ? (
                      <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-3 py-1 border border-emerald-100 rounded-full flex items-center gap-1">
                        <CheckCircle size={10} /> Paid Completed
                      </span>
                    ) : (
                      <span className="text-[9px] font-bold text-amber-500 bg-amber-50 px-3 py-1 border border-amber-100 rounded-full flex items-center gap-1">
                        <AlertTriangle size={10} /> Unpaid Balance
                      </span>
                    )}
                  </div>

                  {profile?.role === 'student' && (
                    <div className="flex items-center gap-2 pt-1.5 w-full">
                      {isPaid ? (
                        <button 
                          onClick={() => handlePrintReceipt(f)}
                          className="w-full flex items-center justify-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 rounded-xl text-[10px] transition active:scale-95 border border-slate-200"
                        >
                          <Receipt size={12} /> View Print Receipt
                        </button>
                      ) : (
                        <button 
                          onClick={() => setCheckoutFee(f)}
                          className="w-full flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl text-[10px] shadow-sm transition active:scale-95"
                        >
                          <CreditCard size={12} /> Authorize Checkout
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* MOCK CREDIT CARD CHECKOUT OVERLAY PANEL (SIDE DISPLAY) */}
        <div className="space-y-4">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Secure Gateway Checkout</h3>
          
          {checkoutFee ? (
            <form 
              onSubmit={handleMockPaySubmit}
              className="bg-white border-2 border-emerald-600 rounded-3xl p-5 shadow-lg space-y-4 relative"
            >
              <div className="border-b border-slate-100 pb-2">
                <h4 className="text-xs font-bold text-emerald-700">AUTHORIZE BILL SETTLEMENT</h4>
                <p className="text-[10px] text-slate-400 uppercase font-mono mt-1 font-bold">{checkoutFee.title}</p>
                <p className="text-lg font-black text-slate-800 mt-2">INR {checkoutFee.amount.toLocaleString()}</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">Mock Visa / Card Number</label>
                  <input 
                    type="text" 
                    required
                    maxLength={16}
                    placeholder="4000 1234 5678 9010"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, ''))}
                    className="w-full text-xs font-bold p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:bg-white focus:border-emerald-600 font-mono tracking-widest text-center"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-slate-400 uppercase">Expiry (MMYY)</label>
                    <input 
                      type="text" 
                      required
                      maxLength={4}
                      placeholder="1228"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value.replace(/\D/g, ''))}
                      className="w-full text-xs font-bold p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:bg-white focus:border-emerald-600 font-mono text-center tracking-widest"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-slate-400 uppercase">CVV Code</label>
                    <input 
                      type="password" 
                      required
                      maxLength={3}
                      placeholder="***"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                      className="w-full text-xs font-bold p-3 border border-slate-200 rounded-xl bg-slate-50 outline-none focus:bg-white focus:border-emerald-600 font-mono text-center tracking-widest"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-[9px] text-slate-500 leading-normal flex items-start gap-1.5">
                <HelpCircle size={14} className="text-slate-400 shrink-0 mt-0.5" />
                This is a simulated sandbox secure terminal payment processor. No actual funds are charged.
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                <button 
                  type="button" 
                  onClick={() => setCheckoutFee(null)}
                  className="text-xs font-bold text-slate-400 hover:text-slate-600"
                >
                  Go Back
                </button>
                <button 
                  type="submit"
                  disabled={isProcessing}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 font-bold px-4 py-2.5 rounded-xl text-xs text-white transition active:scale-95 disabled:opacity-50"
                >
                  {isProcessing ? 'Verifying Card...' : 'Settle Amount'}
                </button>
              </div>
            </form>
          ) : (
            <div className="bg-slate-50 border-2 border-dashed border-slate-200 p-8 rounded-3xl text-center">
              <CreditCard size={32} className="mx-auto text-slate-300 mb-2" />
              <p className="text-[10px] font-bold text-slate-500 uppercase">Select checkout invoicing</p>
              <p className="text-[9px] text-slate-400 mt-1">Ready for sandbox card authorization.</p>
            </div>
          )}
        </div>
      </section>

      {/* DETAILED PRINTABLE POPUP RECEIPT LAYOUT */}
      <AnimatePresence>
        {receiptFee && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border rounded-3xl max-w-lg w-full p-6 shadow-2xl relative"
              id="printable-fee-receipt"
            >
              <div className="text-center border-b border-dashed border-slate-250 pb-4 space-y-1">
                <div className="h-10 w-10 bg-emerald-600 text-white rounded-xl flex items-center justify-center mx-auto shadow-md">
                  <Receipt size={24} />
                </div>
                <h3 className="text-base font-bold text-slate-800">SITAR COLLEGE SUPER APPLICATION</h3>
                <p className="text-[9px] font-medium text-slate-400 tracking-wider">Sagar Institute of Science and Technology (SISTec) Bhopal</p>
                <p className="text-[8px] font-mono text-slate-500">Transaction ID: {receiptFee.payments?.find(p => p.student_id === currentStudentId)?.transaction_id || 'MOCK_TXN'}</p>
              </div>

              <div className="py-4 space-y-3.5 text-xs">
                <div className="flex items-center justify-between text-slate-450 font-semibold uppercase tracking-wider text-[8px] border-b border-slate-50 pb-1">
                  <span>BILLING DETAILS</span>
                  <span>DESCRIPTION</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-slate-450">Student name:</span>
                  <span className="font-bold text-slate-800">{profile?.name}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-450">Department:</span>
                  <span className="font-bold text-slate-800">{profile?.department}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-450">Particular line item:</span>
                  <span className="font-bold text-slate-800">{receiptFee.title}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-450">Authorization Date:</span>
                  <span className="font-bold text-slate-800">
                    {receiptFee.payments?.find(p => p.student_id === currentStudentId)?.pay_date?.split('T')[0] || new Date().toISOString().split('T')[0]}
                  </span>
                </div>

                <div className="bg-emerald-50/70 border border-emerald-100 p-4 rounded-2xl flex items-center justify-between mt-3">
                  <div>
                    <p className="text-[8px] font-bold text-slate-400 uppercase tracking-wider">CHARGED GRAND TOTAL</p>
                    <p className="text-lg font-black text-emerald-800">INR {receiptFee.amount.toLocaleString()}</p>
                  </div>
                  <span className="text-[9px] font-black text-emerald-700 bg-white px-3 py-1 rounded-lg border border-emerald-100 uppercase tracking-widest font-mono">
                    SUCCESS
                  </span>
                </div>
              </div>

              {/* Printable foot actions */}
              <div className="border-t border-slate-50 pt-4 flex items-center justify-between gap-3 print:hidden">
                <button 
                  onClick={() => setReceiptFee(null)}
                  className="text-xs font-bold text-slate-400 hover:text-slate-600 px-3 py-2"
                >
                  Dismiss Receipt
                </button>
                <button 
                  onClick={() => window.print()}
                  className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-2 rounded-xl text-xs transition"
                >
                  <Printer size={12} /> Print Statement
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Fees;
