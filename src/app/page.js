/* eslint-disable */
"use client";

import { useState, useEffect, useRef } from "react";
import { LayoutDashboard, CheckSquare, ShieldCheck, FileText, Save, Camera, Printer, LogOut, Share2, List, PlusCircle, X, Settings, UserCircle, CheckCircle, Clock, Download, RefreshCw, Edit, CreditCard, Search, Building2, ArrowDownLeft, ArrowUpRight, Wallet, Trash2, Monitor } from "lucide-react";
import "./globals.css";

const numberToWords = (num) => {
  if (num === 0) return 'Zero';
  const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  let str = '';
  if ((num = num.toString()).length > 9) return 'overflow';
  let n = ('000000000' + num).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
  if (!n) return ''; 
  str += (n[1] != 0) ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'Crore ' : '';
  str += (n[2] != 0) ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'Lakh ' : '';
  str += (n[3] != 0) ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'Thousand ' : '';
  str += (n[4] != 0) ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'Hundred ' : '';
  str += (n[5] != 0) ? ((str != '') ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) : '';
  return str.trim() + ' Only';
}

export const dynamic = 'force-dynamic';

function normalizeToYMD(dateStr, sheetName = '', dailyPurchaseId = '') {
  if (!dateStr || typeof dateStr !== 'string') return '';
  const trimmed = dateStr.trim();
  if (!trimmed) return '';

  const parts = trimmed.split(/[/.-]/);
  if (parts.length === 3) {
    let year, month, day;
    if (parts[0].length === 4) {
      year = parts[0];
      month = parts[1].padStart(2, '0');
      day = parts[2].padStart(2, '0');
    } else {
      year = parts[2].length === 2 ? `20${parts[2]}` : parts[2];
      const p0 = parseInt(parts[0], 10);
      const p1 = parseInt(parts[1], 10);

      if (p0 > 12) {
        day = parts[0].padStart(2, '0');
        month = parts[1].padStart(2, '0');
      } else if (p1 > 12) {
        month = parts[0].padStart(2, '0');
        day = parts[1].padStart(2, '0');
      } else {
        const purMatch = (dailyPurchaseId || '').match(/PUR-(\d{4})(\d{2})(\d{2})/i);
        if (purMatch) {
          const dMonth = parseInt(purMatch[2], 10);
          const dDay = parseInt(purMatch[3], 10);
          if ((p0 === dMonth && p1 === dDay) || (p0 === dDay && p1 === dMonth)) {
            month = purMatch[2];
            day = purMatch[3];
            return `${year}-${month}-${day}`;
          }
        }
        if (parts[2].length === 4 && trimmed.includes('/')) {
          month = parts[0].padStart(2, '0');
          day = parts[1].padStart(2, '0');
        } else if (sheetName === 'Direct') {
          month = parts[0].padStart(2, '0');
          day = parts[1].padStart(2, '0');
        } else {
          day = parts[0].padStart(2, '0');
          month = parts[1].padStart(2, '0');
        }
      }
    }
    return `${year}-${month}-${day}`;
  }
  return trimmed;
}

const escapeXml = (unsafe) => {
  if (unsafe == null) return "";
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
};

const calcItemAmount = (effWeightKg, ratePer20Kg) => Math.floor((((Number(effWeightKg) || 0) * (Number(ratePer20Kg) || 0)) / 20.0) + 1e-9);

export default function Home() {
  const [role, setRole] = useState(null); // 'helper' or 'admin'
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState("new"); // helper: new, recent | admin: pending, completed, settings
  const [recentEntries, setRecentEntries] = useState([]);
  const [isLoadingRecent, setIsLoadingRecent] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [expandedEntryIdx, setExpandedEntryIdx] = useState(null);

  // Report Tab State
  const [reportDate, setReportDate] = useState(() => {
    const today = new Date();
    return today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
  });
  const [reportEndDate, setReportEndDate] = useState(() => {
    const today = new Date();
    return today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
  });
  const [reportTypeFilter, setReportTypeFilter] = useState("all"); // "all", "APMC", "Direct"
  const [reportPaymentFilter, setReportPaymentFilter] = useState("all"); // "all", "cash", "cheque", "baki"
  const [reportViewMode, setReportViewMode] = useState("both"); // "both", "purchase", "payment"
  const [reportSubTab, setReportSubTab] = useState("rojmed"); // "rojmed" | "daywise"

  // Settings state
  const [voucherSettings, setVoucherSettings] = useState({
    apmcStart: 10001,
    apmcEnd: 19999,
    apmcCurrent: 10001,
    directStart: 20001,
    directEnd: 29999,
    directCurrent: 20001,
    bankName: "ICICI Bank",
    firmName: "DARSHAN SEEDS INDUSTRIES",
    ricohA4DriverA5Mode: true,
  });

  // Entry Form State
  const initialForm = {
    date: typeof window !== "undefined" ? new Date().toISOString().split("T")[0] : "",
    purchaseType: "APMC",
    farmerName: "",
    villageName: "",
    mobileNumber: "",
    items: [{
      variety: "TaG24",
      customVariety: "",
      netWeight: "",
      deductionGrams: "",
      purchaseRate: ""
    }]
  };
  const [formData, setFormData] = useState(initialForm);
      
  // Admin Approval State
  const [editingEntry, setEditingEntry] = useState(null); // The row being approved
  const [paymentData, setPaymentData] = useState({
    cashAmount: "",
    chequeAmount: "",
    chequeNumber: "",
    chequeDate: ""
  });

  const [isProcessing, setIsProcessing] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [directBillFormat, setDirectBillFormat] = useState("modern"); // "modern" or "gujarati"
  const [showExportModal, setShowExportModal] = useState(false);
  const [showChequeModal, setShowChequeModal] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);

  const handleRowClick = (entry) => {
    setSelectedEntry(entry);
    setShowViewModal(true);
  };

  const handlePrintFromView = (type) => {
    setLastSavedData(selectedEntry);
    setShowViewModal(false);
    if (type === 'invoice') setShowInvoiceModal(true);
    if (type === 'cheque') setShowChequeModal(true);
  };
  const [lastSavedData, setLastSavedData] = useState(null); 
  const [exportStartDate, setExportStartDate] = useState("");
  const [exportEndDate, setExportEndDate] = useState("");

  const [chequeSettings, setChequeSettings] = useState({
    dateTop: "1", dateLeft: "15", dateCharSpacing: "5",
    payeeTop: "2.5", payeeLeft: "2",
    amountWordsTop: "3.5", amountWordsLeft: "2", amountWordsWidth: "12",
    amountNumTop: "4", amountNumLeft: "15"
  });

  const [dbSource, setDbSource] = useState("neon");
  const [isMigrating, setIsMigrating] = useState(false);

  // Payment & Receipt Module State
  const initialPaymentForm = {
    receiptNo: "",
    paymentType: "Payment", // "Payment" (ચુકવણી) or "Receipt" (આવક)
    date: new Date().toISOString().split("T")[0],
    partyName: "",
    villageName: "",
    mobileNumber: "",
    paymentMode: "Cash", // "Cash", "Cheque", "RTGS", "UPI"
    amount: "",
    chequeNumber: "",
    chequeDate: "",
    bankName: "ICICI Bank",
    referenceBillNo: "",
    remarks: "",
    updatePurchasePending: true
  };
  const [paymentForm, setPaymentForm] = useState(initialPaymentForm);
  const [paymentsList, setPaymentsList] = useState([]);
  const [isLoadingPayments, setIsLoadingPayments] = useState(false);
  const [paymentSubTab, setPaymentSubTab] = useState("entry"); // "entry" | "history" | "baki" | "cheques"
  const [paymentFilterType, setPaymentFilterType] = useState("all"); // "all" | "Payment" | "Receipt"
  const [paymentFilterDate, setPaymentFilterDate] = useState("");
  const [chequeFilterPreset, setChequeFilterPreset] = useState("future"); // "future" | "today" | "all" | "range"
  const [chequeStartDate, setChequeStartDate] = useState("");
  const [chequeEndDate, setChequeEndDate] = useState("");
  const [showPaymentReceiptModal, setShowPaymentReceiptModal] = useState(false);
  const [selectedPaymentReceipt, setSelectedPaymentReceipt] = useState(null);
  const [isSavingPayment, setIsSavingPayment] = useState(false);

  const fetchPayments = async () => {
    setIsLoadingPayments(true);
    try {
      let url = '/api/payments';
      const params = [];
      if (paymentFilterDate) params.push(`date=${paymentFilterDate}`);
      if (paymentFilterType && paymentFilterType !== 'all') params.push(`type=${paymentFilterType}`);
      if (params.length > 0) url += `?${params.join('&')}`;

      const res = await fetch(url);
      const data = await res.json();
      if (data.success && Array.isArray(data.payments)) {
        setPaymentsList(data.payments);
      }
    } catch (e) {
      console.error("Error fetching payments:", e);
    }
    setIsLoadingPayments(false);
  };

  const handleSavePayment = async (e) => {
    e.preventDefault();
    if (!paymentForm.partyName.trim()) {
      alert("કૃપા કરીને પાર્ટી/ખેડૂતનું નામ લખો.");
      return;
    }
    const amt = parseFloat(paymentForm.amount);
    if (isNaN(amt) || amt <= 0) {
      alert("કૃપા કરીને માન્ય રકમ દાખલ કરો.");
      return;
    }

    setIsSavingPayment(true);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...paymentForm,
          bankName: paymentForm.bankName || voucherSettings.bankName || "ICICI Bank"
        })
      });
      const data = await res.json();
      if (data.success) {
        setSelectedPaymentReceipt(data.payment);
        setShowPaymentReceiptModal(true);
        setPaymentForm({
          ...initialPaymentForm,
          date: paymentForm.date,
          bankName: voucherSettings.bankName || "ICICI Bank"
        });
        fetchPayments();
        fetchRecentEntries(false);
      } else {
        alert("એરર: " + (data.error || "પેમેન્ટ સેવ થઈ શક્યું નથી"));
      }
    } catch (err) {
      alert("નેટવર્ક એરર!");
    }
    setIsSavingPayment(false);
  };

  const handleDeletePayment = async (id) => {
    if (!window.confirm("શું તમે આ પાવતી ખરેખર ડીલીટ કરવા માંગો છો?")) return;
    try {
      const res = await fetch(`/api/payments?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        fetchPayments();
        fetchRecentEntries(false);
      } else {
        alert("એરર: " + (data.error || "ડીલીટ થઈ શક્યું નથી"));
      }
    } catch (e) {
      alert("નેટવર્ક એરર!");
    }
  };

  const handleQuickPayBaki = (bakiItem) => {
    setPaymentForm({
      receiptNo: "",
      paymentType: "Payment",
      date: new Date().toISOString().split("T")[0],
      partyName: bakiItem.farmerName || "",
      villageName: bakiItem.villageName || "",
      mobileNumber: bakiItem.mobileNumber || "",
      paymentMode: "Cash",
      amount: String(bakiItem.amount || ""),
      chequeNumber: "",
      chequeDate: "",
      bankName: voucherSettings.bankName || "ICICI Bank",
      referenceBillNo: String(bakiItem.voucherId || ""),
      remarks: `ખરીદી બિલ #${bakiItem.voucherId} પેટે ચુકવણી`,
      updatePurchasePending: true
    });
    setPaymentSubTab("entry");
    setActiveTab("payment");
  };

  const [isPrintingPdf, setIsPrintingPdf] = useState(false);

  const generateA5PdfBlob = async (elements, { useRicohA4Mode = false } = {}) => {
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import("html2canvas"),
      import("jspdf"),
    ]);

    const tmpCanvas = document.createElement("canvas");
    tmpCanvas.width = 1;
    tmpCanvas.height = 1;
    const tmpCtx = tmpCanvas.getContext("2d", { willReadFrequently: true });
    const toSafeColor = (val) => {
      if (!val || typeof val !== "string") return val;
      if (!val.includes("lab(") && !val.includes("oklch(") && !val.includes("oklab(") && !val.includes("color(")) {
        return val;
      }
      try {
        tmpCtx.clearRect(0, 0, 1, 1);
        tmpCtx.fillStyle = "rgba(0,0,0,0)";
        tmpCtx.fillStyle = val;
        tmpCtx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = tmpCtx.getImageData(0, 0, 1, 1).data;
        if (a === 0) return "transparent";
        if (a === 255) return `rgb(${r}, ${g}, ${b})`;
        return `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`;
      } catch {
        return "#000000";
      }
    };

    const pdfFormat = useRicohA4Mode ? "a4" : "a5";
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: pdfFormat });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = useRicohA4Mode ? 6 : 5;
    const maxW = useRicohA4Mode ? 132 : (pageW - margin * 2);
    const maxH = useRicohA4Mode ? 192 : (pageH - margin * 2);

    for (let i = 0; i < elements.length; i++) {
      const targetEl = elements[i];
      const wasHiddenApmc = targetEl.classList.contains("apmc-second-copy");
      const prevStyle = wasHiddenApmc ? {
        display: targetEl.style.display,
        position: targetEl.style.position,
        left: targetEl.style.left,
        top: targetEl.style.top,
      } : null;

      if (wasHiddenApmc) {
        targetEl.style.display = "block";
        targetEl.style.position = "fixed";
        targetEl.style.left = "-9999px";
        targetEl.style.top = "0";
      }

      const origNodes = [targetEl, ...targetEl.querySelectorAll("*")];
      const styleSnapshots = origNodes.map((node) => {
        const cs = window.getComputedStyle(node);
        return {
          display: cs.display,
          position: cs.position,
          flexDirection: cs.flexDirection,
          justifyContent: cs.justifyContent,
          alignItems: cs.alignItems,
          gridTemplateColumns: cs.gridTemplateColumns,
          gap: cs.gap,
          width: node.tagName === "TABLE" || node === targetEl ? cs.width : "",
          paddingTop: cs.paddingTop,
          paddingRight: cs.paddingRight,
          paddingBottom: cs.paddingBottom,
          paddingLeft: cs.paddingLeft,
          marginTop: cs.marginTop,
          marginRight: cs.marginRight,
          marginBottom: cs.marginBottom,
          marginLeft: cs.marginLeft,
          borderTopWidth: cs.borderTopWidth,
          borderTopStyle: cs.borderTopStyle,
          borderTopColor: toSafeColor(cs.borderTopColor),
          borderRightWidth: cs.borderRightWidth,
          borderRightStyle: cs.borderRightStyle,
          borderRightColor: toSafeColor(cs.borderRightColor),
          borderBottomWidth: cs.borderBottomWidth,
          borderBottomStyle: cs.borderBottomStyle,
          borderBottomColor: toSafeColor(cs.borderBottomColor),
          borderLeftWidth: cs.borderLeftWidth,
          borderLeftStyle: cs.borderLeftStyle,
          borderLeftColor: toSafeColor(cs.borderLeftColor),
          borderRadius: cs.borderRadius,
          borderCollapse: cs.borderCollapse,
          fontFamily: cs.fontFamily,
          fontSize: cs.fontSize,
          fontWeight: cs.fontWeight,
          lineHeight: cs.lineHeight,
          letterSpacing: cs.letterSpacing,
          textAlign: cs.textAlign,
          textTransform: cs.textTransform,
          verticalAlign: cs.verticalAlign,
          color: toSafeColor(cs.color),
          backgroundColor: toSafeColor(cs.backgroundColor),
          boxSizing: cs.boxSizing,
          height: (node.tagName === "IMG" || node.tagName === "TR") ? cs.height : "",
        };
      });

      const markerAttr = "data-pdf-capture-root";
      targetEl.setAttribute(markerAttr, "true");

      const canvas = await html2canvas(targetEl, {
        scale: 2,
        backgroundColor: "#ffffff",
        useCORS: true,
        logging: false,
        onclone: (clonedDoc) => {
          clonedDoc.querySelectorAll('style, link[rel="stylesheet"]').forEach((s) => s.remove());
          clonedDoc.querySelectorAll("*").forEach((el) => {
            const rawStyle = el.getAttribute && el.getAttribute("style");
            if (rawStyle && (rawStyle.includes("lab(") || rawStyle.includes("oklch(") || rawStyle.includes("oklab(") || rawStyle.includes("color("))) {
              const cleaned = rawStyle.replace(/(?:ok)?lab\([^)]*\)|oklch\([^)]*\)|color\([^)]*\)/gi, "#000000");
              el.setAttribute("style", cleaned);
            }
          });
          const clonedRoot = clonedDoc.querySelector(`[${markerAttr}="true"]`);
          if (!clonedRoot) return;
          const clonedNodes = [clonedRoot, ...clonedRoot.querySelectorAll("*")];
          clonedNodes.forEach((cn, idx) => {
            const snap = styleSnapshots[idx];
            if (!snap || !cn.style) return;
            Object.entries(snap).forEach(([k, v]) => {
              if (v !== "" && v !== undefined && v !== null) {
                cn.style[k] = v;
              }
            });
            cn.style.boxShadow = "none";
            cn.style.textShadow = "none";
            cn.style.backgroundImage = "none";
            cn.style.outlineColor = "transparent";
            if (cn.tagName !== "IMG") {
              cn.style.overflow = "visible";
            }
          });
          clonedRoot.style.position = "static";
          clonedRoot.style.left = "auto";
          clonedRoot.style.top = "auto";
          clonedRoot.style.margin = "0";
          clonedRoot.style.marginLeft = "0";
          clonedRoot.style.marginRight = "0";
          clonedRoot.style.marginTop = "0";
          clonedRoot.style.marginBottom = "0";
          if (wasHiddenApmc) {
            clonedRoot.style.display = "block";
          }
          clonedRoot.style.boxShadow = "none";
          clonedRoot.style.backgroundColor = "#ffffff";
        },
      });

      targetEl.removeAttribute(markerAttr);
      if (wasHiddenApmc && prevStyle) {
        targetEl.style.display = prevStyle.display;
        targetEl.style.position = prevStyle.position;
        targetEl.style.left = prevStyle.left;
        targetEl.style.top = prevStyle.top;
      }

      const imgData = canvas.toDataURL("image/png");
      const props = pdf.getImageProperties(imgData);
      let w = maxW;
      let h = (props.height * w) / props.width;
      if (h > maxH) {
        h = maxH;
        w = (props.width * h) / props.height;
      }
      if (i > 0) pdf.addPage(pdfFormat, "portrait");
      pdf.addImage(imgData, "PNG", (pageW - w) / 2, margin, w, h);
    }

    return pdf.output("blob");
  };

  const handlePrintVoucher = async () => {
    const els = Array.from(document.querySelectorAll('#voucher-print-content .print-direct-container, #voucher-print-content .print-apmc-container'));
    if (els.length === 0) {
      window.print();
      return;
    }
    setIsPrintingPdf(true);
    try {
      const pdfBlob = await generateA5PdfBlob(els, { useRicohA4Mode: !!voucherSettings.ricohA4DriverA5Mode });
      const pdfUrl = URL.createObjectURL(pdfBlob);

      const oldFrame = document.getElementById('voucher-pdf-print-frame');
      if (oldFrame) oldFrame.remove();

      const iframe = document.createElement('iframe');
      iframe.id = 'voucher-pdf-print-frame';
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '1px';
      iframe.style.height = '1px';
      iframe.style.border = '0';
      iframe.style.opacity = '0';
      iframe.src = pdfUrl;
      iframe.onload = () => {
        setTimeout(() => {
          try {
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
          } catch (e) {
            window.open(pdfUrl, '_blank');
          }
          setTimeout(() => {
            if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
            URL.revokeObjectURL(pdfUrl);
          }, 60000);
        }, 250);
      };
      document.body.appendChild(iframe);
    } catch (err) {
      console.error("A5 PDF Print Error:", err);
      alert("પ્રિન્ટ તૈયાર કરવામાં એરર: " + (err?.message || err));
    } finally {
      setIsPrintingPdf(false);
    }
  };

  const handlePrintVoucherRef = useRef(null);
  handlePrintVoucherRef.current = handlePrintVoucher;

  const handlePrintPaymentReceipt = () => {
    const style = document.createElement('style');
    style.id = 'payment-print-style';
    style.innerHTML = `
      @media print {
        @page { size: A5 portrait !important; margin: 5mm !important; }
        body * { visibility: hidden !important; }
        #payment-receipt-print-area, #payment-receipt-print-area * { visibility: visible !important; }
        #payment-receipt-print-area {
          position: absolute !important;
          left: 0 !important;
          top: 0 !important;
          width: 136mm !important;
          margin: 0 auto !important;
          padding: 4mm !important;
          border: 1.5px solid #000 !important;
          border-radius: 4px !important;
          background: #ffffff !important;
        }
        .hide-on-print { display: none !important; }
      }
    `;
    document.head.appendChild(style);
    window.print();
    setTimeout(() => {
      const el = document.getElementById('payment-print-style');
      if (el) el.remove();
    }, 1500);
  };

  const handleSharePaymentWhatsApp = (payment) => {
    if (!payment) return;
    const isPay = payment.paymentType === 'Payment';
    let text = `🌾 *${voucherSettings.firmName || "દર્શન સીડ્સ"}* 🌾\n`;
    text += `${isPay ? '🔴 *ચુકવણી વાઉચર (Payment Voucher)*' : '🟢 *આવક પાવતી (Receipt Voucher)*'}\n`;
    text += `--------------------------------\n`;
    text += `📋 *વાઉચર નં:* #${payment.receiptNo}\n`;
    text += `📅 *તારીખ:* ${payment.date ? payment.date.split('-').reverse().join('/') : ''}\n`;
    text += `👤 *પાર્ટી:* ${payment.partyName}${payment.villageName ? ' (' + payment.villageName + ')' : ''}\n`;
    text += `💰 *રકમ:* ₹${Number(payment.amount).toLocaleString('en-IN')}\n`;
    text += `💳 *માધ્યમ:* ${payment.paymentMode}\n`;
    if (payment.paymentMode === 'Cheque') {
      text += `🏦 *ચેક નં:* ${payment.chequeNumber || '—'} ${payment.chequeDate ? `[તા: ${payment.chequeDate.split('-').reverse().join('/')}]` : ''}\n`;
      text += `🏛️ *બેંક:* ${payment.bankName || '—'}\n`;
    }
    if (payment.referenceBillNo) {
      text += `🧾 *સંદર્ભ બિલ:* #${payment.referenceBillNo}\n`;
    }
    if (payment.remarks) {
      text += `📝 *વિગત:* ${payment.remarks}\n`;
    }
    text += `--------------------------------\n`;
    text += `આભાર! 🙏\n`;

    const cleanPhone = payment.mobileNumber ? payment.mobileNumber.replace(/\D/g, '') : '';
    const waUrl = cleanPhone && cleanPhone.length >= 10 
      ? `whatsapp://send?phone=91${cleanPhone.slice(-10)}&text=${encodeURIComponent(text)}` 
      : `whatsapp://send?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank');
  };

  // Remote Print Station State (Office PC / Ripal's PC)
  const [printStationActive, setPrintStationActive] = useState(false);
  const [printStationDevice, setPrintStationDevice] = useState("Office PC");
  const [showPrintStationModal, setShowPrintStationModal] = useState(false);
  const [remotePrintSending, setRemotePrintSending] = useState("");
  const [remotePrintToast, setRemotePrintToast] = useState("");
  const [lastPrintedJobInfo, setLastPrintedJobInfo] = useState(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const shareElementAsPdfWhatsApp = async (selector, fileName, messageText, mobileNumber = "") => {
    const els = Array.from(document.querySelectorAll(selector));
    if (els.length === 0) {
      alert("બિલ પ્રીવ્યૂ મળ્યું નથી.");
      return;
    }
    setIsGeneratingPdf(true);
    try {
      const pdfBlob = await generateA5PdfBlob(els, { useRicohA4Mode: false });
      const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
      const pdfFile = new File([pdfBlob], safeName, { type: "application/pdf" });

      if (typeof navigator !== "undefined" && navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          files: [pdfFile],
          text: messageText,
        });
      } else {
        const blobUrl = URL.createObjectURL(pdfBlob);
        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = safeName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
        setRemotePrintToast("📄 PDF ડાઉનલોડ થઈ ગઈ છે — WhatsApp માં શેર કરો!");
        setTimeout(() => setRemotePrintToast(""), 4000);
        const cleanPhone = mobileNumber ? mobileNumber.replace(/\D/g, "") : "";
        const waUrl = cleanPhone && cleanPhone.length >= 10
          ? `whatsapp://send?phone=91${cleanPhone.slice(-10)}&text=${encodeURIComponent(messageText)}`
          : `whatsapp://send?text=${encodeURIComponent(messageText)}`;
        window.location.href = waUrl;
      }
    } catch (err) {
      if (err?.name !== "AbortError") {
        console.error("PDF Share error:", err);
        alert("PDF શેર કરવામાં એરર: " + (err.message || "કૃપા કરીને ફરી પ્રયાસ કરો."));
      }
    }
    setIsGeneratingPdf(false);
  };

  useEffect(() => {
    const savedActive = localStorage.getItem("printStationActive") === "true";
    const savedDevice = localStorage.getItem("printStationDevice");
    if (savedDevice) setPrintStationDevice(savedDevice);
    if (savedActive) setPrintStationActive(true);
  }, []);

  const togglePrintStation = (active, device) => {
    const targetDev = device || printStationDevice;
    setPrintStationActive(active);
    setPrintStationDevice(targetDev);
    localStorage.setItem("printStationActive", active ? "true" : "false");
    localStorage.setItem("printStationDevice", targetDev);
  };

  const sendRemotePrintJob = async (targetDevice, jobType, data) => {
    if (!data) return;
    setRemotePrintSending(targetDevice);
    try {
      const res = await fetch('/api/print-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetDevice,
          jobType,
          voucherId: data.voucherId || data.receiptNo || '',
          partyName: data.farmerName || data.partyName || '',
          payload: data
        })
      });
      const result = await res.json();
      if (result.success) {
        setRemotePrintToast(`✅ પ્રિન્ટ "${targetDevice}" પર મોકલી દીધી છે!`);
        setTimeout(() => setRemotePrintToast(""), 3500);
      } else {
        alert("પ્રિન્ટ મોકલવામાં એરર: " + (result.error || ""));
      }
    } catch (e) {
      alert("નેટવર્ક એરર! પ્રિન્ટ મોકલી શકાઈ નથી.");
    }
    setRemotePrintSending("");
  };

  useEffect(() => {
    if (!printStationActive || !role) return;
    let isChecking = false;

    const pollJobs = async () => {
      if (isChecking) return;
      isChecking = true;
      try {
        const res = await fetch(`/api/print-jobs?device=${encodeURIComponent(printStationDevice)}&status=pending`);
        const data = await res.json();
        if (data.success && Array.isArray(data.jobs) && data.jobs.length > 0) {
          const job = data.jobs[0];
          // Mark as printed immediately so it won't double-print
          await fetch('/api/print-jobs', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: job.id, status: 'printed' })
          });

          setLastPrintedJobInfo({
            id: job.id,
            voucherId: job.voucherId,
            partyName: job.partyName,
            jobType: job.jobType,
            time: new Date().toLocaleTimeString('en-IN')
          });

          if (job.jobType === 'payment') {
            setShowInvoiceModal(false);
            setShowChequeModal(false);
            setSelectedPaymentReceipt(job.payload);
            setShowPaymentReceiptModal(true);
            setTimeout(() => handlePrintPaymentReceipt(), 450);
          } else if (job.jobType === 'cheque') {
            setShowInvoiceModal(false);
            setShowPaymentReceiptModal(false);
            setLastSavedData(job.payload);
            setShowChequeModal(true);
            setTimeout(() => window.print(), 450);
          } else {
            setShowChequeModal(false);
            setShowPaymentReceiptModal(false);
            setLastSavedData(job.payload);
            setShowInvoiceModal(true);
            setTimeout(() => handlePrintVoucherRef.current?.(), 650);
          }
        }
      } catch (e) {
        console.error("Print Station poll error:", e);
      }
      isChecking = false;
    };

    pollJobs();
    const timer = setInterval(pollJobs, 3500);
    return () => clearInterval(timer);
  }, [printStationActive, printStationDevice, role]);

  useEffect(() => {
    if (showChequeModal) {
      const style = document.createElement('style');
      style.innerHTML = `
        @media print { 
          @page { size: 20.3cm 8.9cm !important; margin: 0 !important; } 
          body * { visibility: hidden; }
          #cheque-print-only, #cheque-print-only * { visibility: visible; }
          #cheque-print-only { position: absolute; top: 0; left: 0; width: 100%; margin: 0; padding: 0; }
        }
      `;
      style.id = 'cheque-print-style';
      document.head.appendChild(style);
    } else {
      const style = document.getElementById('cheque-print-style');
      if (style) style.remove();
    }
  }, [showChequeModal]);

  useEffect(() => {
    const today = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const firstDay = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-01`;
    const todayStr = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
    setExportStartDate(firstDay);
    setExportEndDate(todayStr);
  }, []);

  useEffect(() => {
    const savedSettings = localStorage.getItem("voucherSettings");
    if (savedSettings) {
      const parsed = JSON.parse(savedSettings);
      if (parsed.start && !parsed.apmcStart) {
        setVoucherSettings(prev => ({
          ...prev,
          apmcStart: parsed.start,
          apmcEnd: parsed.end,
          apmcCurrent: parsed.current,
          directStart: 20001,
          directEnd: 29999,
          directCurrent: 20001,
          bankName: parsed.bankName || "SBI",
          firmName: parsed.firmName || "DARSHAN SEEDS INDUSTRIES",
          ricohA4DriverA5Mode: parsed.ricohA4DriverA5Mode !== undefined ? parsed.ricohA4DriverA5Mode : true
        }));
      } else {
        setVoucherSettings(prev => ({
          ...prev,
          ...parsed,
          ricohA4DriverA5Mode: parsed.ricohA4DriverA5Mode !== undefined ? parsed.ricohA4DriverA5Mode : true
        }));
      }
    }

    // Hydrate persistent settings from Neon Postgres Cloud DB if available
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          if (data.isNeon) setDbSource("neon");
          if (data.settings) {
            if (data.settings.voucherSettings) {
              const vs = data.settings.voucherSettings;
              const merged = {
                ...vs,
                ricohA4DriverA5Mode: vs.ricohA4DriverA5Mode !== undefined ? vs.ricohA4DriverA5Mode : true
              };
              setVoucherSettings(prev => ({ ...prev, ...merged }));
              localStorage.setItem("voucherSettings", JSON.stringify(merged));
            }
            if (data.settings.chequeSettings) {
              setChequeSettings(data.settings.chequeSettings);
              localStorage.setItem("chequeSettings", JSON.stringify(data.settings.chequeSettings));
            }
          }
        }
      })
      .catch(err => console.error("Cloud settings fetch error:", err));
  }, []);

  useEffect(() => {
    const savedRole = localStorage.getItem("userRole");
    const savedUser = localStorage.getItem("purchaseApp_user");
    if (savedRole) {
      setRole(savedRole);
      setActiveTab(savedRole === 'admin' ? 'dashboard' : 'new');
    }
    if (savedUser) setLoginUsername(savedUser);
    const savedCheque = localStorage.getItem("chequeSettings");
    if (savedCheque) {
      setChequeSettings(JSON.parse(savedCheque));
    }
  }, []);

  useEffect(() => {
    const handleWheel = (e) => {
      if (document.activeElement.type === "number") {
        document.activeElement.blur();
      }
    };
    window.addEventListener("wheel", handleWheel);
    return () => window.removeEventListener("wheel", handleWheel);
  }, []);

  const fetchRecentEntries = async (forceAll = false) => {
    setIsLoadingRecent(true);
    try {
      let url = '/api/sheets/read?tab=' + activeTab + '&limit=' + (activeTab === 'report' ? '2000' : (activeTab === 'payment' || activeTab === 'pending') ? '300' : '50');
      if (activeTab === 'dashboard') {
         const d = new Date();
         const currentYear = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
         const nextYear = currentYear + 1;
         url = `/api/sheets/read?tab=dashboard&startDate=${currentYear}-04-01&endDate=${nextYear}-03-31`;
      } else if (forceAll === true && startDate && endDate) {
        url = `/api/sheets/read?tab=${activeTab}&startDate=${startDate}&endDate=${endDate}`;
      }
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setRecentEntries(data.data);
        if (data.source) setDbSource(data.source);
      } else {
        setRecentEntries([]);
      }
    } catch (error) {
      console.error("Error fetching entries:", error);
      setRecentEntries([]);
    }
    setIsLoadingRecent(false);
  };

  useEffect(() => {
    if (role === "admin" || activeTab === "recent" || activeTab === "pending" || activeTab === "completed" || activeTab === "report" || activeTab === "payment") {
      fetchRecentEntries();
    }
    if (activeTab === "payment") {
      fetchPayments();
    }
  }, [activeTab, role]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoggingIn(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUsername, password: loginPassword })
      });
      const data = await res.json();
      if (data.success) {
        setRole(data.role);
        localStorage.setItem("userRole", data.role);
        if (data.settings) {
          setVoucherSettings(prev => ({...prev, ...data.settings}));
          localStorage.setItem("voucherSettings", JSON.stringify(data.settings));
        }
        setActiveTab(data.role === 'admin' ? 'dashboard' : 'new');
      } else {
        alert(data.error);
      }
    } catch (e) {
      alert("નેટવર્ક એરર!");
    }
    setIsLoggingIn(false);
  };

  const netWeight = formData.items?.reduce((sum, item) => sum + (parseFloat(item.netWeight) || 0), 0) || 0;
  const totalDeduction = formData.items?.reduce((sum, item) => sum + ((parseFloat(item.netWeight) || 0) / 35.0) * ((parseFloat(item.deductionGrams) || 0) / 1000), 0) || 0;
  
  // કપાત બાદ કરતાં પોઈન્ટ પછીની રકમ ધ્યાને લેવાતી નથી (ફક્ત પૂર્ણાંક કિલો)
  const finalWeight = formData.items?.reduce((sum, item) => {
    const nw = parseFloat(item.netWeight) || 0;
    const ded = parseFloat(item.deductionGrams) || 0;
    const itemEff = Math.floor(Math.max(0, nw - ((nw / 35.0) * (ded / 1000))));
    return sum + itemEff;
  }, 0) || 0;

  const finalAmount = formData.items?.reduce((sum, item) => {
    const nw = parseFloat(item.netWeight) || 0;
    const ded = parseFloat(item.deductionGrams) || 0;
    const itemEff = Math.floor(Math.max(0, nw - ((nw / 35.0) * (ded / 1000))));
    const pr = parseFloat(item.purchaseRate) || 0;
    return sum + calcItemAmount(itemEff, pr);
  }, 0) || 0;

  const purchaseRate = finalWeight > 0 ? (finalAmount / (finalWeight / 20.0)).toFixed(2) : 0; // Average rate

  useEffect(() => {
    setPaymentData(prev => {
      // If user explicitly chose "પેમેન્ટ બાકી" (both cash and cheque are "0"), keep them 0
      if (prev.cashAmount === "0" && prev.chequeAmount === "0") {
        return prev;
      }
      // If full cash mode
      if (parseFloat(prev.cashAmount) > 0 && (parseFloat(prev.chequeAmount) || 0) === 0) {
        return { ...prev, cashAmount: finalAmount.toString(), chequeAmount: "0" };
      }
      // If partial cash mode
      if (prev.cashAmount !== "" && parseFloat(prev.cashAmount) > 0 && parseFloat(prev.cashAmount) < finalAmount) {
        const cash = parseFloat(prev.cashAmount) || 0;
        return { ...prev, chequeAmount: Math.max(0, finalAmount - cash).toString() };
      }
      // If partial cheque mode
      if (prev.chequeAmount !== "" && parseFloat(prev.chequeAmount) > 0 && parseFloat(prev.chequeAmount) < finalAmount) {
        const cheque = parseFloat(prev.chequeAmount) || 0;
        return { ...prev, cashAmount: Math.max(0, finalAmount - cheque).toString() };
      }
      // Default to full cheque if finalAmount > 0 and not explicitly baki
      if (finalAmount > 0) {
        return { ...prev, chequeAmount: finalAmount.toString(), cashAmount: "0" };
      }
      return prev;
    });
  }, [finalAmount]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleItemChange = (index, e) => {
    const { name, value } = e.target;
    const newItems = [...formData.items];
    newItems[index] = { ...newItems[index], [name]: value };
    setFormData((prev) => ({ ...prev, items: newItems }));
  };

  const handleAddItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, { variety: "TaG24", customVariety: "", netWeight: "", deductionGrams: "", purchaseRate: "" }]
    }));
  };

  const handleRemoveItem = (index) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  const handlePaymentChange = (e) => {
    const { name, value } = e.target;
    setPaymentData((prev) => {
      const newData = { ...prev, [name]: value };
      if (name === "cashAmount") {
        if (value !== "") {
          const cash = parseFloat(value) || 0;
          newData.chequeAmount = Math.max(0, finalAmount - cash).toString();
        }
      } else if (name === "chequeAmount") {
        if (value !== "") {
          const cheque = parseFloat(value) || 0;
          newData.cashAmount = Math.max(0, finalAmount - cheque).toString();
        }
      }
      return newData;
    });
  };

  const handlePhotoCapture = (e, setPhotoFunc) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onloadend = () => setPhotoFunc({ base64: reader.result, file: file });
  };

  const uploadPhoto = async (photoObj, type) => {
    if (!photoObj) return null;
    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: photoObj.base64, filename: `${type}_${photoObj.file.name}` })
      });
      const result = await response.json();
      if (result.success) return result.url;
      return null;
    } catch (e) {
      console.error(e);
      return null;
    }
  };


  // HELPER SUBMIT
  const handleHelperSubmit = async (e) => {
    e.preventDefault();
    if (isProcessing) return;
    const isAPMC = formData.purchaseType === "APMC";
    setIsProcessing(true);

    try {
      const manualVoucher = (role === "admin" && formData.voucherId && formData.voucherId.trim() !== "")
        ? formData.voucherId.trim()
        : "";
      const startVoucher = isAPMC ? (parseInt(voucherSettings.apmcStart, 10) || 10001) : (parseInt(voucherSettings.directStart, 10) || 1);
      const endVoucher = isAPMC ? (parseInt(voucherSettings.apmcEnd, 10) || 999999) : (parseInt(voucherSettings.directEnd, 10) || 999999);

      const actualVariety = formData.variety === "Other" ? formData.customVariety : formData.variety;
      const cashVal = parseFloat(paymentData.cashAmount) || 0;
      const chequeVal = parseFloat(paymentData.chequeAmount) || 0;
      const isPaid = (cashVal + chequeVal) >= finalAmount;

      const payload = {
        ...formData,
        voucherId: manualVoucher,
        autoAssignVoucher: !manualVoucher,
        voucherSeriesStart: startVoucher,
        voucherSeriesEnd: endVoucher,
        sheetName: isAPMC ? "APMC" : "Direct",
        dailyPurchaseId: "",
        variety: actualVariety,
        netWeight,
        totalDeduction: totalDeduction.toFixed(2),
        finalWeight: finalWeight.toString(),
        finalAmount,
        status: (role === "admin" && isPaid) ? "Completed" : "Pending",
        cashAmount: role === "admin" ? (paymentData.cashAmount !== "" ? paymentData.cashAmount : "0") : "",
        chequeAmount: role === "admin" ? (paymentData.chequeAmount !== "" ? paymentData.chequeAmount : "0") : "",
        chequeNumber: role === "admin" ? paymentData.chequeNumber : "",
        chequeDate: role === "admin" ? (paymentData.chequeDate || formData.date) : "",
        mobileNumber: formData.mobileNumber,
        bankName: role === "admin" ? (voucherSettings.bankName || "") : "",
        itemsJSON: JSON.stringify(formData.items)
      };

      const response = await fetch('/api/sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await response.json();

      if (result.success) {
        const savedPayload = {
          ...payload,
          id: result.id,
          rowIndex: result.id,
          voucherId: result.voucherId || payload.voucherId,
          dailyPurchaseId: result.dailyPurchaseId || payload.dailyPurchaseId
        };

        const newSettings = {
          ...voucherSettings,
          apmcCurrent: isAPMC ? (parseInt(savedPayload.voucherId, 10) || voucherSettings.apmcCurrent) + 1 : voucherSettings.apmcCurrent,
          directCurrent: !isAPMC ? (parseInt(savedPayload.voucherId, 10) || voucherSettings.directCurrent) + 1 : voucherSettings.directCurrent
        };
        setVoucherSettings(newSettings);
        localStorage.setItem("voucherSettings", JSON.stringify(newSettings));
        fetch('/api/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ voucherSettings: newSettings })
        }).catch(err => console.error("Cloud voucher count save error:", err));

        if (role === "admin") {
          setLastSavedData(savedPayload);
          setShowInvoiceModal(true);
          setRecentEntries(prev => [savedPayload, ...prev]);
          setFormData(initialForm);
          setPaymentData({ cashAmount: "", chequeAmount: "", chequeNumber: "", chequeDate: "" });
          setActiveTab("completed");
        } else {
          alert("એન્ટ્રી સફળતાપૂર્વક થઈ ગઈ છે! હવે એડમિન તેને ચેક કરશે.");
          setFormData(initialForm);
        }
      } else {
        alert("સેવ કરવામાં ભૂલ: " + result.error);
      }
    } catch (error) {
      console.error(error);
      alert("નેટવર્ક એરર");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeletePurchase = async (entry) => {
    if (!entry?.id) {
      alert("આ એન્ટ્રીનું ID મળ્યું નથી (કૃપા કરીને પેજ રિફ્રેશ કરો).");
      return;
    }
    if (!window.confirm(`શું તમે વાઉચર નં. #${entry.voucherId || ''} (${entry.farmerName || ''}) વાળી એન્ટ્રી કાયમ માટે ડીલીટ કરવા માંગો છો?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/sheets?id=${entry.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setRecentEntries(prev => prev.filter(item => item.id !== entry.id));
        setExpandedEntryIdx(null);
        if (editingEntry?.id === entry.id) setEditingEntry(null);
      } else {
        alert("ડીલીટ કરવામાં ભૂલ: " + (data.error || ""));
      }
    } catch (err) {
      alert("નેટવર્ક એરર!");
    }
  };

  // ADMIN APPROVE SUBMIT
  const handleAdminApprove = async (e) => {
    e.preventDefault();
    if (isProcessing) return;
    setIsProcessing(true);

    try {
      const actualVariety = formData.variety === "Other" ? formData.customVariety : formData.variety;

      const cashVal = parseFloat(paymentData.cashAmount) || 0;
      const chequeVal = parseFloat(paymentData.chequeAmount) || 0;
      const isPaid = (cashVal + chequeVal) >= finalAmount;

      const payload = {
        id: editingEntry.id,
        rowIndex: editingEntry.rowIndex,
        oldSheetName: editingEntry.sheetName,
        purchaseType: formData.purchaseType,
        sheetName: formData.purchaseType === "APMC" ? "APMC" : "Direct",
        voucherId: formData.voucherId || editingEntry.voucherId,
        date: formData.date,
        dailyPurchaseId: editingEntry.dailyPurchaseId,
        farmerName: formData.farmerName,
        variety: actualVariety,
        netWeight,
        deductionGrams: "",
        totalDeduction: totalDeduction.toFixed(2),
        finalWeight: finalWeight.toString(),
        purchaseRate,
        finalAmount,
        status: isPaid ? "Completed" : "Pending",
        cashAmount: paymentData.cashAmount !== "" ? paymentData.cashAmount : "0",
        chequeAmount: paymentData.chequeAmount !== "" ? paymentData.chequeAmount : "0",
        chequeNumber: paymentData.chequeNumber || "",
        chequeDate: paymentData.chequeDate || formData.date || "",
        bankName: voucherSettings.bankName || "",
        mobileNumber: formData.mobileNumber,
        itemsJSON: JSON.stringify(formData.items)
      };

      const response = await fetch('/api/sheets/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (result.success) {
        setLastSavedData(payload);
        setShowInvoiceModal(true);
        setRecentEntries(prev => prev.map(item =>
          (item.id === editingEntry.id || (item.voucherId === editingEntry.voucherId && item.sheetName === editingEntry.sheetName))
            ? { ...item, ...payload }
            : item
        ));
        setEditingEntry(null);
      } else {
        alert("અપ્રુવ કરવામાં ભૂલ: " + result.error);
      }
    } catch (error) {
      console.error(error);
      alert("નેટવર્ક એરર");
    } finally {
      setIsProcessing(false);
    }
  };

  const openApprovalModal = (entry) => {
    setEditingEntry(entry);
    let parsedItems = [];
    try {
      if (entry.itemsJSON) {
        parsedItems = JSON.parse(entry.itemsJSON);
      }
    } catch (e) {
      console.error("Failed to parse itemsJSON", e);
    }
    if (!parsedItems || parsedItems.length === 0) {
      parsedItems = [{
        variety: entry.variety || "TaG24",
        customVariety: "",
        netWeight: entry.netWeight || "",
        deductionGrams: entry.deductionGrams || "1500",
        purchaseRate: entry.purchaseRate || ""
      }];
    }

    // Ensure date is formatted as YYYY-MM-DD for date input
    let formattedDate = "";
    if (entry.date) {
      formattedDate = normalizeToYMD(entry.date, entry.sheetName);
    }
    if (!formattedDate) {
      formattedDate = new Date().toISOString().split("T")[0];
    }

    setFormData({
      purchaseType: (entry.sheetName === 'APMC' || entry.sheetName === 'Sheet1') ? 'APMC' : 'Direct',
      date: formattedDate,
      farmerName: entry.farmerName,
      villageName: entry.villageName || "",
      mobileNumber: entry.mobileNumber || "",
      voucherId: entry.voucherId,
      items: parsedItems
    });
    setPaymentData({
      cashAmount: entry.cashAmount || "",
      chequeAmount: entry.chequeAmount || "",
      chequeNumber: entry.chequeNumber || "",
      chequeDate: entry.chequeDate || entry.date || formattedDate || ""
    });
  };

  const handleExportTallyXML = async (sheetFilter) => {
    let entriesToExport = recentEntries;
    try {
      const res = await fetch(`/api/sheets/read?tab=completed&startDate=${exportStartDate}&endDate=${exportEndDate}`);
      const data = await res.json();
      if (data.success) {
        entriesToExport = data.data;
      }
    } catch (e) {
      console.error("Failed to fetch full data for export:", e);
    }

    const normExportStart = normalizeToYMD(exportStartDate);
    const normExportEnd = normalizeToYMD(exportEndDate);

    const completedEntries = entriesToExport.filter(e => {
      const actualSheetName = e.sheetName || e.purchaseType || 'APMC';
      if (e.status?.trim().toLowerCase() !== 'completed') return false;
      if (sheetFilter !== 'ALL' && actualSheetName !== sheetFilter) return false;
      const entryDateStr = normalizeToYMD(e.date, actualSheetName, e.dailyPurchaseId);
      return entryDateStr && entryDateStr >= normExportStart && entryDateStr <= normExportEnd;
    });

    if (completedEntries.length === 0) {
      alert(`${exportStartDate} થી ${exportEndDate} સુધીની કોઈ ${sheetFilter === 'ALL' ? 'APMC / Direct' : (sheetFilter === 'APMC' ? 'APMC' : 'Direct')} કમ્પ્લીટ એન્ટ્રી મળી નથી!`);
      return;
    }

    const companyName = voucherSettings.firmName || "DARSHAN SEEDS INDUSTRIES";

    let xml = `<?xml version="1.0" encoding="utf-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Import Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
        <STATICVARIABLES>
          <SVCURRENTCOMPANY>${escapeXml(companyName)}</SVCURRENTCOMPANY>
        </STATICVARIABLES>
      </REQUESTDESC>
      <REQUESTDATA>`;

    completedEntries.forEach(entry => {
      const ymd = normalizeToYMD(entry.date, entry.sheetName || entry.purchaseType, entry.dailyPurchaseId);
      const tallyDate = ymd ? ymd.replace(/-/g, "") : "";

      const voucherNo = escapeXml(entry.voucherId);
      const farmerName = escapeXml(entry.farmerName);
      const total = parseFloat(entry.finalAmount) || 0;

      let bankAmt = parseFloat(entry.chequeAmount) || 0;
      let cashAmt = parseFloat(entry.cashAmount) || 0;
      if (bankAmt === 0 && cashAmt === 0 && total > 0) {
        bankAmt = total;
      }

      const rawCheque = entry.chequeNumber || "";
      const chequeNo = rawCheque.replace(/[^0-9]/g, '');

      const bankLedger = escapeXml(entry.bankName || voucherSettings.bankName || "icici bank ltd cc");
      const cashLedger = "Cash";
      const purchaseLedger = "Purchase";
      const entrySheetName = entry.sheetName || entry.purchaseType || 'APMC';
      const partyName = escapeXml(entrySheetName === 'Direct' ? "FARMERS PURCHASE DIRECT" : "FARMERS PURCHASE APMC");
      const voucherType = "Point of Purchase";

      xml += `
        <TALLYMESSAGE xmlns:UDF="TallyUDF">
          <VOUCHER VCHTYPE="${voucherType}" ACTION="Create" OBJVIEW="Invoice Voucher View">
            <DATE>${tallyDate}</DATE>
            <VOUCHERTYPENAME>${voucherType}</VOUCHERTYPENAME>
            <VOUCHERNUMBER>${voucherNo}</VOUCHERNUMBER>
            <PARTYNAME>${partyName}</PARTYNAME>
            <PARTYLEDGERNAME>${bankLedger}</PARTYLEDGERNAME>
            <BASICBUYERNAME>${escapeXml(companyName)}</BASICBUYERNAME>
            <BASICBASEPARTYNAME>${partyName}</BASICBASEPARTYNAME>
            <PERSISTEDVIEW>Invoice Voucher View</PERSISTEDVIEW>
            <VCHENTRYMODE>Item Invoice</VCHENTRYMODE>`;

      if (chequeNo) {
        xml += `
            <POSCHEQUENUMBER>${chequeNo}</POSCHEQUENUMBER>`;
      }

      xml += `
            <UDF:UDF_CMPAUTHORISEDPLACE.LIST DESC="\`UDF_CMPAuthorisedPlace\`\`POPSellerNameUDF\`" ISLIST="YES" TYPE="String" INDEX="10050">
              <UDF:UDF_CMPAUTHORISEDPLACE DESC="\`UDF_CMPAuthorisedPlace\`\`POPSellerNameUDF\`">${farmerName}</UDF:UDF_CMPAUTHORISEDPLACE>
            </UDF:UDF_CMPAUTHORISEDPLACE.LIST>`;

      let items = [];
      try {
        if (entry.itemsJSON) {
          items = typeof entry.itemsJSON === 'string' ? JSON.parse(entry.itemsJSON) : entry.itemsJSON;
        }
      } catch (e) {}

      if (!Array.isArray(items) || items.length === 0) {
        items = [{
          netWeight: entry.finalWeight || entry.netWeight || 0,
          deductionGrams: entry.deductionGrams || 0,
          purchaseRate: entry.purchaseRate || 0,
        }];
      }

      if (items.length === 1) {
        const qty = Math.floor(parseFloat(entry.finalWeight) || parseFloat(items[0].netWeight) || 0);
        let rate20kg = parseFloat(entry.purchaseRate) || parseFloat(items[0].purchaseRate) || 0;
        const rate = rate20kg > 0 ? (rate20kg / 20).toFixed(2) : (qty > 0 && total > 0 ? (total / qty).toFixed(2) : "0.00");
        const itemName = "Magfali";

        xml += `
            <ALLINVENTORYENTRIES.LIST>
              <STOCKITEMNAME>${itemName}</STOCKITEMNAME>
              <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
              <RATE>${rate}/k.g.</RATE>
              <AMOUNT>-${total}</AMOUNT>
              <ACTUALQTY>${qty} k.g.</ACTUALQTY>
              <BILLEDQTY>${qty} k.g.</BILLEDQTY>
              <BATCHALLOCATIONS.LIST>
                <GODOWNNAME>Main Location</GODOWNNAME>
                <BATCHNAME>Primary Batch</BATCHNAME>
                <AMOUNT>-${total}</AMOUNT>
                <ACTUALQTY>${qty} k.g.</ACTUALQTY>
                <BILLEDQTY>${qty} k.g.</BILLEDQTY>
              </BATCHALLOCATIONS.LIST>
              <ACCOUNTINGALLOCATIONS.LIST>
                <LEDGERNAME>${purchaseLedger}</LEDGERNAME>
                <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
                <AMOUNT>-${total}</AMOUNT>
              </ACCOUNTINGALLOCATIONS.LIST>
            </ALLINVENTORYENTRIES.LIST>`;
      } else {
        items.forEach(it => {
          const deductionGrams = Number(it.deductionGrams) || 0;
          const rawWt = Number(it.netWeight) || 0;
          const wKg = Math.floor(deductionGrams > 0 ? (rawWt - ((rawWt / 35.0) * (deductionGrams / 1000))) : rawWt);
          const itemQty = wKg;
          const rate20kg = Number(it.purchaseRate) || 0;
          const itemAmt = calcItemAmount(wKg, rate20kg);
          const rate = rate20kg > 0 ? (rate20kg / 20).toFixed(2) : (itemQty > 0 ? (itemAmt / itemQty).toFixed(2) : "0.00");
          const itemName = "Magfali";

          xml += `
            <ALLINVENTORYENTRIES.LIST>
              <STOCKITEMNAME>${itemName}</STOCKITEMNAME>
              <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
              <RATE>${rate}/k.g.</RATE>
              <AMOUNT>-${itemAmt}</AMOUNT>
              <ACTUALQTY>${itemQty} k.g.</ACTUALQTY>
              <BILLEDQTY>${itemQty} k.g.</BILLEDQTY>
              <BATCHALLOCATIONS.LIST>
                <GODOWNNAME>Main Location</GODOWNNAME>
                <BATCHNAME>Primary Batch</BATCHNAME>
                <AMOUNT>-${itemAmt}</AMOUNT>
                <ACTUALQTY>${itemQty} k.g.</ACTUALQTY>
                <BILLEDQTY>${itemQty} k.g.</BILLEDQTY>
              </BATCHALLOCATIONS.LIST>
              <ACCOUNTINGALLOCATIONS.LIST>
                <LEDGERNAME>${purchaseLedger}</LEDGERNAME>
                <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
                <AMOUNT>-${itemAmt}</AMOUNT>
              </ACCOUNTINGALLOCATIONS.LIST>
            </ALLINVENTORYENTRIES.LIST>`;
        });
      }

      if (bankAmt > 0) {
        xml += `
            <LEDGERENTRIES.LIST>
              <LEDGERNAME>${bankLedger}</LEDGERNAME>
              <POSPAYMENTTYPE>Bank</POSPAYMENTTYPE>
              <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
              <LEDGERFROMITEM>No</LEDGERFROMITEM>
              <REMOVEZEROENTRIES>Yes</REMOVEZEROENTRIES>
              <ISPARTYLEDGER>Yes</ISPARTYLEDGER>
              <AMOUNT>${bankAmt}</AMOUNT>
              <BANKALLOCATIONS.LIST>
                <DATE>${tallyDate}</DATE>
                <INSTRUMENTDATE>${tallyDate}</INSTRUMENTDATE>
                <TRANSACTIONTYPE>Cheque/DD</TRANSACTIONTYPE>
                <PAYMENTMODE>Transacted</PAYMENTMODE>
                <INSTRUMENTNUMBER>${chequeNo}</INSTRUMENTNUMBER>
                <AMOUNT>${bankAmt}</AMOUNT>
              </BANKALLOCATIONS.LIST>
            </LEDGERENTRIES.LIST>`;
      }

      if (cashAmt > 0) {
        xml += `
            <LEDGERENTRIES.LIST>
              <LEDGERNAME>${cashLedger}</LEDGERNAME>
              <POSPAYMENTTYPE>Cash</POSPAYMENTTYPE>
              <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
              <LEDGERFROMITEM>No</LEDGERFROMITEM>
              <REMOVEZEROENTRIES>Yes</REMOVEZEROENTRIES>
              <ISPARTYLEDGER>Yes</ISPARTYLEDGER>
              <AMOUNT>${cashAmt}</AMOUNT>
            </LEDGERENTRIES.LIST>`;
      }

      xml += `
          </VOUCHER>
        </TALLYMESSAGE>`;
    });

    xml += `
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;

    const blob = new Blob([xml], { type: 'text/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const prefix = sheetFilter === 'ALL' ? 'All_APMC_Direct' : (sheetFilter === 'APMC' ? 'APMC' : 'Direct');
    a.download = `Tally_${prefix}_${exportStartDate}_to_${exportEndDate}.xml`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // --- RENDERING ---

  if (role === null) {
    return (
      <main style={{ padding: "2rem", maxWidth: "400px", margin: "10vh auto", display: "flex", flexDirection: "column" }} className="glass-panel animate-fade-in">
        <h1 style={{ textAlign: "center", color: "var(--primary)", marginBottom: "2rem" }}>લૉગિન (Login)</h1>
        <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div className="form-group">
            <label className="form-label">યુઝરનેમ (Username)</label>
            <input type="text" value={loginUsername} onChange={e => setLoginUsername(e.target.value)} className="form-input" required />
          </div>
          <div className="form-group">
            <label className="form-label">પાસવર્ડ (Password)</label>
            <input type="password" value={loginPassword} onChange={e => setLoginPassword(e.target.value)} className="form-input" required />
          </div>
          <button type="submit" className="btn btn-primary" style={{ padding: "1rem", marginTop: "1rem" }} disabled={isLoggingIn}>
            {isLoggingIn ? "લોગીન ચાલુ છે..." : "લૉગિન કરો"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main style={{ padding: "1rem", maxWidth: "900px", margin: "0 auto", width: "100%" }} className="app-container">
      {/* PREMIUM TOP HEADER */}
      <div className="main-content-wrapper" style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "visible", minHeight: "100vh" }}>


      <div className="main-content" style={{ width: "100%" }}>
        <header className="hide-on-print premium-header" style={{ width: "100%", margin: 0, maxWidth: "none", boxSizing: "border-box" }}>
        <div className="header-logo-section">
          <img src="/logo.png" alt="Logo" className="header-logo" onError={(e) => { e.target.style.display = 'none' }} />
          <div className="header-title">
            <span className="title-krishi" style={{ fontSize: "1.2rem", fontWeight: "900", letterSpacing: "1px", marginLeft: "0.5rem" }}>{voucherSettings.firmName || "DARSHAN SEEDS"}</span>
            <span className="title-subtitle">Purchase ERP</span>
          </div>
        </div>

        <nav className="header-nav" style={{ gap: "0.4rem", justifyContent: "center" }}>
          {role === "admin" && (
            <button onClick={() => setActiveTab("dashboard")} className={`header-nav-btn ${activeTab === "dashboard" ? "active" : ""}`} title="Dashboard">
              <LayoutDashboard className="nav-icon" />
              <span className="nav-label">Dashboard</span>
            </button>
          )}
          {(role === "helper" || role === "admin") && (
            <button onClick={() => { setActiveTab("new"); setFormData(initialForm); }} className={`header-nav-btn ${activeTab === "new" ? "active" : ""}`} title="New Entry">
              <PlusCircle className="nav-icon" />
              <span className="nav-label">New Entry</span>
            </button>
          )}
          {role === "helper" && (
            <button onClick={() => setActiveTab("recent")} className={`header-nav-btn ${activeTab === "recent" ? "active" : ""}`} title="Records">
              <CheckSquare className="nav-icon" />
              <span className="nav-label">Records</span>
            </button>
          )}
          {role === "admin" && (
            <button onClick={() => setActiveTab("completed")} className={`header-nav-btn ${activeTab === "completed" ? "active" : ""}`} title="Records">
              <CheckSquare className="nav-icon" />
              <span className="nav-label">Records</span>
            </button>
          )}
          {(role === "admin" || role === "helper") && (
            <button onClick={() => setActiveTab("report")} className={`header-nav-btn ${activeTab === "report" ? "active" : ""}`} title="Report">
              <FileText className="nav-icon" />
              <span className="nav-label">રિપોર્ટ</span>
            </button>
          )}
          {(role === "admin" || role === "helper") && (
            <button onClick={() => { setActiveTab("payment"); fetchPayments(); }} className={`header-nav-btn ${activeTab === "payment" ? "active" : ""}`} title="પેમેન્ટ">
              <CreditCard className="nav-icon" />
              <span className="nav-label">પેમેન્ટ</span>
            </button>
          )}
          {role === "admin" && (
            <button onClick={() => setActiveTab("pending")} className={`header-nav-btn ${activeTab === "pending" ? "active" : ""}`} title="Pending">
              <Clock className="nav-icon" />
              <span className="nav-label">Pending</span>
              {recentEntries.filter(e => e.status === 'Pending').length > 0 && (
                <span className="nav-badge-inline">{recentEntries.filter(e => e.status === 'Pending').length}</span>
              )}
            </button>
          )}
          {role === "admin" && (
            <button onClick={() => setActiveTab("settings")} className={`header-nav-btn ${activeTab === "settings" ? "active" : ""}`} title="Settings">
              <Settings className="nav-icon" />
              <span className="nav-label">Settings</span>
            </button>
          )}
        </nav>

        <div className="header-profile">
          <button
            type="button"
            onClick={() => setShowPrintStationModal(true)}
            className="btn"
            style={{
              padding: "0.4rem 0.75rem",
              fontSize: "0.8rem",
              display: "flex",
              alignItems: "center",
              gap: "0.35rem",
              border: printStationActive ? "2px solid #16a34a" : "1.5px solid var(--primary)",
              background: printStationActive ? "#dcfce7" : "#f0fdf4",
              color: printStationActive ? "#166534" : "var(--primary)",
              fontWeight: "800",
              borderRadius: "20px",
              whiteSpace: "nowrap"
            }}
            title="Remote Print Station (Office PC / Ripal's PC)"
          >
            <Monitor size={15} />
            <span>{printStationActive ? `🟢 ${printStationDevice}` : "Print PC"}</span>
          </button>
          <div className="profile-badge">
             
            {loginUsername ? loginUsername : (role === 'admin' ? 'Admin' : 'User')}
          </div>
          <button onClick={() => { setRole(null); localStorage.removeItem("userRole"); localStorage.removeItem("purchaseApp_user"); }} className="logout-btn">
            <LogOut size={20} />
          </button>
        </div>
      </header>

      {/* NEW ENTRY */}
      {(role === "helper" || role === "admin") && activeTab === "new" && (
        <div className="animate-fade-in hide-on-print" style={{ padding: "1.5rem" }}>
          <form onSubmit={handleHelperSubmit}>
            
            {/* Header / Meta */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", marginBottom: "1.5rem", gap: "1rem" }}>
              <div>
                <h2 style={{ fontSize: "1.5rem", fontWeight: "800", color: "var(--text-main)", margin: 0 }}>Purchase Entry</h2>
                <span style={{ color: "var(--text-muted)", fontSize: "0.85rem", fontWeight: "600", textTransform: "uppercase", letterSpacing: "1px" }}>NEW RECORD</span>
              </div>
              <div style={{ display: "flex", gap: "1rem" }}>
                <input type="date" className="form-input" name="date" value={formData.date} onChange={handleInputChange} required style={{ width: "100%", maxWidth: "160px", borderRadius: "50px", padding: "0.5rem 1rem", border: "1px solid #e2e8f0" }} />
                {role === "admin" && (
                  <input type="tel" inputMode="numeric" pattern="[0-9]*" className="form-input" name="voucherId" value={formData.voucherId || ""} onChange={handleInputChange} placeholder="Auto Voucher #" style={{ width: "100%", maxWidth: "150px", borderRadius: "50px", padding: "0.5rem 1rem", border: "1px solid #e2e8f0" }} />
                )}
              </div>
            </div>

            {/* PURCHASE TYPE */}
            <div style={{ marginBottom: "0.75rem" }}>
              <div className="purchase-type-cards">
                <div className={`purchase-type-card ${formData.purchaseType === "APMC" ? "active" : ""}`} onClick={() => handleInputChange({ target: { name: 'purchaseType', value: 'APMC' } })}>
                  <span className="title">🏢 APMC</span>
                </div>
                <div className={`purchase-type-card ${formData.purchaseType === "Direct" ? "active" : ""}`} onClick={() => handleInputChange({ target: { name: 'purchaseType', value: 'Direct' } })}>
                  <span className="title">🚜 Direct</span>
                </div>
              </div>
            </div>

            {/* FARMER DETAILS (Admin only usually, but let's show it for both if we want, or match role) */}
            {role === "admin" && (
              <div className="farmer-details-inline">
                <div className="farmer-input-wrapper">
                  <span style={{ color: "var(--primary)" }}>👤</span>
                  <input type="text" name="farmerName" value={formData.farmerName || ""} onChange={handleInputChange} required placeholder="Farmer Name" />
                </div>
                <div className="farmer-input-wrapper">
                  <span style={{ color: "var(--primary)" }}>📍</span>
                  <input type="text" name="villageName" value={formData.villageName || ""} onChange={handleInputChange} required placeholder="Village" />
                </div>
                <div className="farmer-input-wrapper">
                  <span style={{ color: "var(--primary)" }}>📱</span>
                  <input type="tel" inputMode="numeric" pattern="[0-9]*" name="mobileNumber" value={formData.mobileNumber || ""} onChange={handleInputChange} placeholder="મોબાઈલ નં. (મરજિયાત)" maxLength="10" />
                </div>
              </div>
            )}

            {/* ITEMS SECTION */}
            <div className="items-section-premium">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <h3 style={{ margin: 0 }}>Items</h3>
                  <span style={{ background: "var(--primary)", color: "white", padding: "0.1rem 0.6rem", borderRadius: "20px", fontSize: "0.8rem", fontWeight: "700" }}>{formData.items.length}</span>
                </div>
                <button type="button" onClick={handleAddItem} className="btn" style={{ background: "transparent", color: "var(--primary)", border: "1px solid var(--primary)", padding: "0.4rem 1rem", borderRadius: "50px", fontSize: "0.9rem", fontWeight: "600" }}>
                  + Add Item
                </button>
              </div>

              <div className="table-responsive" style={{ overflowX: "auto", width: "100%", paddingBottom: "10px" }}>
<div style={{ minWidth: "650px" }}>
<div className="items-header">
                <div>VARIETY</div>
                <div>NET WT (KG)</div>
                <div>DEDUCTION (G / 35KG)</div>
                <div>RATE (₹/20KG)</div>
                <div>AMOUNT</div>
                <div></div>
              </div>

              {formData.items?.map((item, index) => {
                // Calculate amount live for display
                const w = parseFloat(item.netWeight) || 0;
                const d = parseFloat(item.deductionGrams) || 0;
                const r = parseFloat(item.purchaseRate) || 0;
                const totalDed = (w / 35) * (d / 1000);
                const finalW = Math.floor(Math.max(0, w - totalDed));
                const amount = calcItemAmount(finalW, r);
                
                return (
                  <div key={index} className="item-row-premium">
                    <select name="variety" value={item.variety} onChange={(e) => handleItemChange(index, e)}>
                      <option value="TaG24">TaG24</option>
                      <option value="G20">G20</option>
                      <option value="TJ37">TJ37</option>
                      <option value="BT32">BT32</option>
                      <option value="Other">Other</option>
                    </select>
                    <input type="number" step="0.01" name="netWeight" value={item.netWeight} onChange={(e) => handleItemChange(index, e)} required placeholder="વજન (કિલો)" />
                    <input type="number" name="deductionGrams" value={item.deductionGrams} onChange={(e) => handleItemChange(index, e)} required placeholder="કપાત (ગ્રામ)" />
                    <input type="number" name="purchaseRate" value={item.purchaseRate} onChange={(e) => handleItemChange(index, e)} required placeholder="Rate (₹/20kg)" />
                    <div className="amount-col">
                      <div>₹{amount.toLocaleString('en-IN')}</div>
                      {finalW > 0 && d > 0 && (
                        <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: "normal" }}>
                          ({finalW} kg અસરકારક)
                        </div>
                      )}
                    </div>
                    {formData.items.length > 1 && (
                      <button type="button" onClick={() => handleRemoveItem(index)} style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", fontSize: "1.2rem", padding: "0" }}>✖</button>
                    )}
                  </div>
                )
              })}

              </div>
</div>
<div className="total-bar-premium">
                <div style={{ fontSize: "1rem", fontWeight: "600", opacity: 0.9 }}>{finalWeight} KG TOTAL EFFECTIVE WEIGHT</div>
                <div style={{ fontSize: "1.5rem", fontWeight: "800" }}>₹{finalAmount.toLocaleString('en-IN')}</div>
              </div>
            </div>

            {role === "admin" && (
              <>
                <h3 style={{ borderBottom: "1px solid var(--surface-border)", paddingBottom: "0.5rem", marginTop: "1.5rem", marginBottom: "0.75rem", color: "var(--text-main)" }}>પેમેન્ટ વિગતો</h3>
                
                {/* 3 QUICK PAYMENT OPTIONS */}
                <div className="payment-quick-options">
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentData({
                        cashAmount: finalAmount.toString(),
                        chequeAmount: "0",
                        chequeNumber: "",
                        chequeDate: ""
                      });
                    }}
                    className={`payment-quick-btn ${((parseFloat(paymentData.cashAmount) || 0) > 0 && (parseFloat(paymentData.chequeAmount) || 0) === 0) ? "active-cash" : ""}`}
                  >
                    💵 પૂરા રોકડ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentData({
                        cashAmount: "0",
                        chequeAmount: finalAmount.toString(),
                        chequeNumber: paymentData.chequeNumber || "",
                        chequeDate: paymentData.chequeDate || formData.date
                      });
                    }}
                    className={`payment-quick-btn ${((parseFloat(paymentData.chequeAmount) || 0) > 0 && (parseFloat(paymentData.cashAmount) || 0) === 0) ? "active-cheque" : ""}`}
                  >
                    🏦 પૂરો ચેક
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentData({
                        cashAmount: "0",
                        chequeAmount: "0",
                        chequeNumber: "",
                        chequeDate: ""
                      });
                    }}
                    className={`payment-quick-btn ${(paymentData.cashAmount === "0" && paymentData.chequeAmount === "0") ? "active-baki" : "baki-outline"}`}
                  >
                    ⏳ પેમેન્ટ બાકી
                  </button>
                </div>

                <div className="payment-section-grid">
                  <div className="payment-box">
                    <div className="payment-box-title">💵 રોકડ (CASH)</div>
                    <input type="number" className="form-input" name="cashAmount" value={paymentData.cashAmount} onChange={handlePaymentChange} placeholder="રકમ (₹)" style={{ fontSize: "1.2rem", padding: "0.85rem", background: "rgba(16, 185, 129, 0.05)", fontWeight: "bold" }} />
                  </div>

                  <div className="payment-box">
                    <div className="payment-box-title">🏦 ચેક (CHEQUE)</div>
                    <input type="number" className="form-input" name="chequeAmount" value={paymentData.chequeAmount} onChange={handlePaymentChange} placeholder="રકમ (₹)" style={{ fontSize: "1.2rem", padding: "0.85rem", marginBottom: "0.6rem", background: "rgba(16, 185, 129, 0.05)", fontWeight: "bold" }} />
                    
                    {/* CHEQUE NUMBER AND DATE SIDE BY SIDE */}
                    <div className="grid-equal-2" style={{ gap: "0.5rem", marginBottom: "0.5rem" }}>
                      <div>
                        <label className="form-label" style={{ fontSize: "0.78rem", marginBottom: "2px", fontWeight: "600" }}>ચેક નંબર:</label>
                        <input type="tel" inputMode="numeric" pattern="[0-9]*" className="form-input" name="chequeNumber" value={paymentData.chequeNumber} onChange={handlePaymentChange} placeholder="દા.ત. 123456" />
                      </div>
                      <div>
                        <label className="form-label" style={{ fontSize: "0.78rem", marginBottom: "2px", fontWeight: "600" }}>📅 તારીખ:</label>
                        <input type="date" className="form-input" name="chequeDate" value={paymentData.chequeDate || formData.date} onChange={handlePaymentChange} />
                      </div>
                    </div>

                    {/* BANK NAME SHIFTED BELOW */}
                    <div>
                      <input type="text" className="form-input" disabled value={`🏦 ${voucherSettings.bankName || 'ICICI Bank'}`} style={{ background: "rgba(0,0,0,0.02)", color: "var(--text-muted)", fontSize: "0.85rem", padding: "0.45rem 0.65rem" }} title="બેંકનું નામ" />
                    </div>
                  </div>
                </div>

                {/* LIVE PAYMENT STATUS BANNER */}
                {(() => {
                  const cashVal = parseFloat(paymentData.cashAmount) || 0;
                  const chequeVal = parseFloat(paymentData.chequeAmount) || 0;
                  const paidTotal = cashVal + chequeVal;
                  const bakiAmt = finalAmount - paidTotal;

                  if (bakiAmt > 0) {
                    return (
                      <div style={{ marginTop: "0.75rem", padding: "0.6rem 0.85rem", background: "#fef2f2", border: "1px solid #fca5a5", borderRadius: "8px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.95rem" }}>
                        <span style={{ color: "#dc2626", fontWeight: "600" }}>⏳ પેમેન્ટ બાકી (Payment Due):</span>
                        <strong style={{ color: "#dc2626", fontSize: "1.1rem" }}>₹{bakiAmt.toLocaleString('en-IN')}</strong>
                      </div>
                    );
                  } else {
                    return (
                      <div style={{ marginTop: "0.75rem", padding: "0.6rem 0.85rem", background: "#ecfdf5", border: "1px solid #6ee7b7", borderRadius: "8px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.95rem" }}>
                        <span style={{ color: "#059669", fontWeight: "600" }}>✅ પૂર્ણ ચૂકવાયેલ (Full Paid):</span>
                        <strong style={{ color: "#059669", fontSize: "1.1rem" }}>₹{paidTotal.toLocaleString('en-IN')}</strong>
                      </div>
                    );
                  }
                })()}
              </>
            )}

            <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "1.5rem", padding: "1rem", fontSize: "1.1rem", borderRadius: "50px" }} disabled={isProcessing}>
              {isProcessing ? "પ્રોસેસિંગ..." : (role === "admin" ? (((parseFloat(paymentData.cashAmount)||0) + (parseFloat(paymentData.chequeAmount)||0) >= finalAmount) ? "સેવ કરો (Save & Final)" : "સેવ કરો (પેમેન્ટ બાકી)") : "સેવ કરો (Save)")}
            </button>
          </form>
        </div>
      )}

      
      {/* ADMIN: DASHBOARD */}
      {role === "admin" && activeTab === "dashboard" && (
        <div className="animate-fade-in hide-on-print" style={{ padding: 0, width: "100%", boxSizing: "border-box" }}>
          <div style={{ marginBottom: "2rem" }}>
            <span style={{ fontSize: "0.85rem", fontWeight: "bold", color: "var(--primary)", letterSpacing: "1px", textTransform: "uppercase" }}>Workspace</span>
            
            <p style={{ color: "var(--text-muted)" }}>{recentEntries.length} total entries · live summary</p>
          </div>

          {(() => {
            let totalPurchases = 0;
            let cashPaid = 0;
            let chequePaid = 0;
            let entriesToday = 0;
            let todayPurchasesSum = 0;
            let todayCashSum = 0;
            let todayChequeSum = 0;
            let todayWeightSum = 0;
            let apmcSum = 0;
            let directSum = 0;
            let totalWeight = 0;
            
            const today = new Date();
            const todayYMD = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
            const todayDMY = String(today.getDate()).padStart(2, '0') + '/' + String(today.getMonth() + 1).padStart(2, '0') + '/' + today.getFullYear();
            const todayMDY = String(today.getMonth() + 1).padStart(2, '0') + '/' + String(today.getDate()).padStart(2, '0') + '/' + today.getFullYear();

            recentEntries.forEach(entry => {
              const finalAmt = Number(entry.finalAmount) || 0;
              const cashAmt = Number(entry.cashAmount) || 0;
              const chequeAmt = Number(entry.chequeAmount) || 0;
              const weight = Number(entry.finalWeight) || 0;

              totalPurchases += finalAmt;
              totalWeight += weight;
              cashPaid += cashAmt;
              chequePaid += chequeAmt;

              const entryNorm = normalizeToYMD(entry.date, entry.sheetName);
              const isToday = (
                entryNorm === todayYMD ||
                entry.date === todayYMD ||
                entry.date === todayDMY ||
                entry.date === todayMDY
              );

              if (isToday) {
                entriesToday++;
                todayPurchasesSum += finalAmt;
                todayCashSum += cashAmt;
                todayChequeSum += chequeAmt;
                todayWeightSum += weight;
              }

              if (entry.sheetName === 'APMC') {
                apmcSum += finalAmt;
              } else {
                directSum += finalAmt;
              }
            });

            const apmcPct = totalPurchases > 0 ? Math.round((apmcSum / totalPurchases) * 100) : 0;
            const directPct = totalPurchases > 0 ? Math.round((directSum / totalPurchases) * 100) : 0;

            return (
              <>
                <div className="dashboard-grid">
                  <div className="dashboard-card" style={{ paddingBottom: "1.5rem" }}>
                    <span className="dashboard-card-title">Total Purchases</span>
                    <span className="dashboard-card-value">₹{totalPurchases.toLocaleString('en-IN')}</span>
                    <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "0.5rem", fontWeight: "600", background: "rgba(0,0,0,0.03)", padding: "0.5rem", borderRadius: "8px" }}>
                      વજન: {totalWeight.toFixed(2)} KG <br/>
                      દળો: ₹{totalWeight > 0 ? ((totalPurchases / totalWeight) * 20).toFixed(2) : 0}
                    </div>
                    <div className="dashboard-card-icon">🌾</div>
                  </div>
                  <div className="dashboard-card">
                    <span className="dashboard-card-title">Cash Paid</span>
                    <span className="dashboard-card-value">₹{cashPaid.toLocaleString('en-IN')}</span>
                    <div className="dashboard-card-icon yellow">💵</div>
                  </div>
                  <div className="dashboard-card">
                    <span className="dashboard-card-title">Cheque Paid</span>
                    <span className="dashboard-card-value">₹{chequePaid.toLocaleString('en-IN')}</span>
                    <div className="dashboard-card-icon">🏦</div>
                  </div>
                  <div className="dashboard-card">
                    <span className="dashboard-card-title">Total Entries</span>
                    <span className="dashboard-card-value">{recentEntries.length}</span>
                    <div className="dashboard-card-icon">🗂️</div>
                  </div>
                </div>

                <h3 style={{ fontSize: "1.1rem", marginTop: "2rem", marginBottom: "1rem" }}>Today's Summary</h3>
                <div className="dashboard-grid">
                  <div className="dashboard-card" style={{ paddingBottom: "1.5rem" }}>
                    <span className="dashboard-card-title">Today's Purchases</span>
                    <span className="dashboard-card-value">₹{todayPurchasesSum.toLocaleString('en-IN')}</span>
                    <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "0.5rem", fontWeight: "600", background: "rgba(0,0,0,0.03)", padding: "0.5rem", borderRadius: "8px" }}>
                      વજન: {todayWeightSum.toFixed(2)} KG <br/>
                      દળો: ₹{todayWeightSum > 0 ? ((todayPurchasesSum / todayWeightSum) * 20).toFixed(2) : 0}
                    </div>
                    <div className="dashboard-card-icon">🌾</div>
                  </div>
                  <div className="dashboard-card">
                    <span className="dashboard-card-title">Today's Cash</span>
                    <span className="dashboard-card-value">₹{todayCashSum.toLocaleString('en-IN')}</span>
                    <div className="dashboard-card-icon yellow">💵</div>
                  </div>
                  <div className="dashboard-card">
                    <span className="dashboard-card-title">Today's Cheque</span>
                    <span className="dashboard-card-value">₹{todayChequeSum.toLocaleString('en-IN')}</span>
                    <div className="dashboard-card-icon">🏦</div>
                  </div>
                  <div className="dashboard-card">
                    <span className="dashboard-card-title">Entries Today</span>
                    <span className="dashboard-card-value">{entriesToday}</span>
                    <div className="dashboard-card-icon">📈</div>
                  </div>
                </div>

                <div className="purchase-mix-card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h3 style={{ margin: 0, fontSize: "1.1rem" }}>Purchase All</h3>
                    <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>All time</span>
                  </div>
                  
                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1.5rem", fontSize: "0.9rem", fontWeight: "600" }}>
                    <span style={{ color: "var(--primary)", display: "flex", alignItems: "center", gap: "0.5rem" }}>🏢 APMC</span>
                    <span>₹{apmcSum.toLocaleString('en-IN')} · {apmcPct}%</span>
                  </div>
                  <div className="mix-bar-container" style={{ marginBottom: "1rem" }}>
                    <div className="mix-bar-apmc" style={{ width: apmcPct + '%' }}></div>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1rem", fontSize: "0.9rem", fontWeight: "600" }}>
                    <span style={{ color: "#f59e0b", display: "flex", alignItems: "center", gap: "0.5rem" }}>🚜 Direct</span>
                    <span>₹{directSum.toLocaleString('en-IN')} · {directPct}%</span>
                  </div>
                  <div className="mix-bar-container">
                    <div className="mix-bar-direct" style={{ width: directPct + '%' }}></div>
                  </div>
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* ADMIN OR HELPER: LIST TABS */}
      {["recent", "pending", "completed"].includes(activeTab) && (
        <div className="animate-fade-in hide-on-print" style={{ padding: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap", gap: "1rem" }}>
            <h2 style={{ color: "var(--primary)", margin: 0 }}>લિસ્ટ</h2>
            <div className="date-filter-container">
              {activeTab !== 'pending' && (
                <>
                  <input type="date" className="form-input filter-date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ padding: "0.4rem", fontSize: "0.9rem" }} />
                  <span style={{color: "var(--text-muted)"}}>થી</span>
                  <input type="date" className="form-input filter-date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={{ padding: "0.4rem", fontSize: "0.9rem" }} />
                  <button onClick={() => fetchRecentEntries(true)} className="btn btn-primary" style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.5rem 1rem", fontSize: "0.9rem" }}>
                    <Search size={16} /> શોધો
                  </button>
                </>
              )}
              <button onClick={() => {setStartDate(""); setEndDate(""); fetchRecentEntries(false);}} className="btn btn-outline" style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.5rem 1rem", fontSize: "0.9rem" }}>
                <RefreshCw size={16} /> રિફ્રેશ
              </button>
              {activeTab === "completed" && (
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button onClick={() => setShowExportModal(true)} className="btn btn-outline" style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.5rem 1rem", borderColor: "var(--primary)", color: "var(--primary)", fontSize: "0.9rem" }}>
                    <Download size={16} /> XML ડાઉનલોડ
                  </button>
                </div>
              )}
            </div>
          </div>
          
          {isLoadingRecent ? <p>લોડ થઈ રહ્યું છે...</p> : (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {recentEntries
                .filter(entry => {
                  if (activeTab === "pending") return entry.status === "Pending";
                  if (activeTab === "completed") return entry.status === "Completed";
                  return true; // "recent" shows all for helper
                })
                .map((entry, idx) => (
                <div key={idx} onClick={() => setExpandedEntryIdx(expandedEntryIdx === idx ? null : idx)} style={{ background: "white", padding: "1rem", borderRadius: "12px", border: `2px solid ${entry.status?.trim() === 'Completed' ? 'var(--success)' : 'var(--danger)'}`, boxShadow: "0 2px 10px rgba(0,0,0,0.05)", cursor: "pointer" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                    <span style={{ fontWeight: "bold", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      {entry.voucherId} 
                      <span style={{ fontSize: "0.75rem", background: "rgba(46, 125, 50, 0.1)", color: "var(--primary)", padding: "2px 6px", borderRadius: "4px" }}>
                        {entry.sheetName === 'APMC' ? 'APMC' : 'Direct'}
                      </span>
                    </span>
                    <span style={{ fontSize: "0.9rem" }}>{entry.status === 'Pending' ? <span style={{color: "var(--danger)"}}>બાકી</span> : <span style={{color: "var(--success)"}}>ફાઈનલ</span>}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div>{entry.farmerName}{entry.villageName ? ` - ${entry.villageName}` : ''} <small>({entry.variety || (entry.itemsJSON ? (() => { try { const items = JSON.parse(entry.itemsJSON); return items.map(i => i.variety === 'Other' ? i.customVariety : i.variety).filter(Boolean).join(', '); } catch(e) { return ''; } })() : '')})</small></div>
                      <div style={{ fontSize: "0.9rem", color: "var(--text-muted)" }}>વજન: {Math.floor(Number(entry.finalWeight))}kg | ₹{Number(entry.finalAmount).toLocaleString()}</div>
                    </div>
                    {role === "admin" && entry.status === "Pending" && (
                      <button onClick={(e) => { e.stopPropagation(); openApprovalModal(entry); }} className="btn btn-primary" style={{ padding: "0.5rem" }}>
                        અપ્રુવ કરો
                      </button>
                    )}
                  </div>
                  
                  {expandedEntryIdx === idx && (
                    <div style={{ marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid rgba(0,0,0,0.1)", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem" }}>
                        <span>રોકડ: <strong>₹{entry.cashAmount || 0}</strong></span>
                        <span>ચેક: <strong>₹{entry.chequeAmount || 0}</strong></span>
                      </div>
                      
                      <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem", justifyContent: "flex-end", flexWrap: "wrap" }}>
                        {role === "admin" && (
                          <button onClick={(e) => { e.stopPropagation(); handleDeletePurchase(entry); }} className="btn btn-outline" style={{ padding: "0.5rem", borderColor: "#dc2626", color: "#dc2626" }} title="ડીલીટ કરો">
                            <Trash2 size={16} /> ડીલીટ
                          </button>
                        )}
                        {entry.status === "Completed" && (
                          <>
                            {role === "admin" && (
                              <button onClick={(e) => { e.stopPropagation(); openApprovalModal(entry); }} className="btn btn-outline" style={{ padding: "0.5rem" }} title="Edit Entry">
                                <Edit size={16} /> એડિટ 
                              </button>
                            )}
                            <button onClick={(e) => { e.stopPropagation(); setLastSavedData(entry); setShowInvoiceModal(true); }} className="btn btn-primary" style={{ padding: "0.5rem" }} title="Print Voucher">
                              <Printer size={16} /> પહોંચ
                            </button>
                            {(parseFloat(entry.chequeAmount) > 0) && (
                              <button onClick={(e) => { e.stopPropagation(); setLastSavedData(entry); setShowChequeModal(true); }} className="btn btn-outline" style={{ padding: "0.5rem", borderColor: "var(--primary)", color: "var(--primary)" }} title="Print Cheque">
                                <CreditCard size={16} /> ચેક 
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ADMIN: APPROVAL MODAL */}
      {editingEntry && (
        <div className="modal-overlay">
          <div className="glass-panel animate-fade-in" style={{ padding: "1.5rem", maxWidth: "500px", width: "90%", maxHeight: "90vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1rem" }}>
              <h2 style={{ color: "var(--primary)" }}>{editingEntry.status === "Completed" ? "એન્ટ્રી એડિટ કરો" : "ચેક અને અપ્રુવ કરો"} (વાઉચર: {editingEntry.voucherId})</h2>
              <button onClick={() => { setEditingEntry(null); setFormData(initialForm); }} className="btn btn-outline" style={{ padding: "0.5rem" }}><X size={18} /></button>
            </div>
            
            <form onSubmit={handleAdminApprove}>
              <div className="grid-responsive-2" style={{ marginBottom: "1rem" }}>
                <div className="form-group">
                  <label className="form-label">તારીખ (Date)</label>
                  <input 
                    type="date" 
                    className="form-input" 
                    name="date" 
                    value={formData.date || ""} 
                    onChange={handleInputChange} 
                    required 
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">વાઉચર નં. (વિકલ્પ)</label>
                  <input type="tel" inputMode="numeric" pattern="[0-9]*" className="form-input" name="voucherId" value={formData.voucherId || ""} onChange={handleInputChange} required />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: "1rem" }}>
                <label className="form-label">ખરીદીનો પ્રકાર</label>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button type="button" onClick={() => handleInputChange({ target: { name: 'purchaseType', value: 'APMC' } })} className={`btn ${formData.purchaseType === 'APMC' ? 'btn-primary' : 'btn-outline'}`} style={{ flex: 1, padding: "0.5rem", fontSize: "0.9rem" }}>APMC</button>
                  <button type="button" onClick={() => handleInputChange({ target: { name: 'purchaseType', value: 'Direct' } })} className={`btn ${formData.purchaseType === 'Direct' ? 'btn-primary' : 'btn-outline'}`} style={{ flex: 1, padding: "0.5rem", fontSize: "0.9rem" }}>ડાયરેક્ટ</button>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: "1rem" }}><label className="form-label">ખેડૂત</label><input type="text" className="form-input" name="farmerName" value={formData.farmerName} onChange={handleInputChange} required /></div>
              <div className="grid-responsive-2" style={{ marginBottom: "1rem" }}>
                <div className="form-group"><label className="form-label">ગામનું નામ</label><input type="text" className="form-input" name="villageName" value={formData.villageName || ""} onChange={handleInputChange} /></div>
                <div className="form-group"><label className="form-label">મોબાઈલ નં.</label><input type="tel" className="form-input" name="mobileNumber" value={formData.mobileNumber} onChange={handleInputChange} maxLength="10" pattern="\d{10}" /></div>
              </div>

              <h3 style={{ marginTop: "1rem", borderBottom: "1px solid var(--surface-border)", paddingBottom: "0.5rem", color: "var(--text-main)", fontSize: "1rem" }}>વજન અને ભાવની વિગતો</h3>
              {formData.items?.map((item, index) => (
                <div key={index} style={{ border: "1px solid var(--surface-border)", padding: "1rem", borderRadius: "8px", marginTop: "1rem", position: "relative" }}>
                  {formData.items.length > 1 && (
                    <button type="button" onClick={() => handleRemoveItem(index)} style={{ position: "absolute", top: "0.5rem", right: "0.5rem", background: "none", border: "none", color: "red", cursor: "pointer" }}><X size={20} /></button>
                  )}
                  <div className="form-group">
                    <label className="form-label">જાત</label>
                    <select className="form-input" name="variety" value={item.variety} onChange={(e) => handleItemChange(index, e)}>
                      <option value="TaG24">TaG24</option>
                      <option value="G20">G20</option>
                      <option value="TJ37">TJ37</option>
                      <option value="BT32">BT32</option>
                      <option value="Other">બીજી (Other)</option>
                    </select>
                  </div>
                  {item.variety === "Other" && (
                    <div className="form-group" style={{ marginTop: "1rem" }}>
                      <label className="form-label">જાતનું નામ લખો</label>
                      <input type="text" className="form-input" name="customVariety" value={item.customVariety} onChange={(e) => handleItemChange(index, e)} required />
                    </div>
                  )}
                  <div className="grid-equal-2" style={{ marginTop: "1rem" }}>
                    <div className="form-group">
                      <label className="form-label">વજન</label>
                      <input type="number" step="0.01" className="form-input" name="netWeight" value={item.netWeight} onChange={(e) => handleItemChange(index, e)} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">કપાત (ગ્રામ/35kg)</label>
                      <input type="number" className="form-input" name="deductionGrams" value={item.deductionGrams} onChange={(e) => handleItemChange(index, e)} required />
                    </div>
                    <div className="form-group" style={{ gridColumn: "span 2" }}>
                      <label className="form-label">ભાવ (૨૦ કિલોના)</label>
                      <input type="number" className="form-input" name="purchaseRate" value={item.purchaseRate} onChange={(e) => handleItemChange(index, e)} required />
                    </div>
                  </div>
                </div>
              ))}
              <button type="button" onClick={handleAddItem} className="btn btn-outline" style={{ marginTop: "1rem", marginBottom: "1rem", width: "100%", display: "flex", justifyContent: "center", alignItems: "center", gap: "0.5rem" }}><PlusCircle size={18} /> વધુ વજન ઉમેરો</button>

              <div style={{ padding: "1rem", background: "rgba(16, 185, 129, 0.1)", marginBottom: "1.5rem", borderRadius: "8px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                <span>અસરકારક વજન: <strong style={{ fontSize: "1.15rem", color: "var(--text-main)" }}>{finalWeight} kg</strong></span>
                <span>ફાઈનલ રકમ: <strong style={{ fontSize: "1.4rem", color: "var(--success)" }}>₹ {finalAmount.toLocaleString('en-IN')}</strong></span>
              </div>

              {/* PAYMENT SECTION */}
              <h3 style={{ borderBottom: "1px solid var(--surface-border)", paddingBottom: "0.5rem", marginBottom: "0.75rem", color: "var(--text-main)" }}>પેમેન્ટ વિગતો</h3>
              
              {/* 3 QUICK PAYMENT OPTIONS */}
              <div className="payment-quick-options">
                <button
                  type="button"
                  onClick={() => {
                    setPaymentData({
                      cashAmount: finalAmount.toString(),
                      chequeAmount: "0",
                      chequeNumber: "",
                      chequeDate: ""
                    });
                  }}
                  className={`payment-quick-btn ${((parseFloat(paymentData.cashAmount) || 0) > 0 && (parseFloat(paymentData.chequeAmount) || 0) === 0) ? "active-cash" : ""}`}
                >
                  💵 પૂરા રોકડ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentData({
                      cashAmount: "0",
                      chequeAmount: finalAmount.toString(),
                      chequeNumber: paymentData.chequeNumber || "",
                      chequeDate: paymentData.chequeDate || formData.date
                    });
                  }}
                  className={`payment-quick-btn ${((parseFloat(paymentData.chequeAmount) || 0) > 0 && (parseFloat(paymentData.cashAmount) || 0) === 0) ? "active-cheque" : ""}`}
                >
                  🏦 પૂરો ચેક
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentData({
                      cashAmount: "0",
                      chequeAmount: "0",
                      chequeNumber: "",
                      chequeDate: ""
                    });
                  }}
                  className={`payment-quick-btn ${(paymentData.cashAmount === "0" && paymentData.chequeAmount === "0") ? "active-baki" : "baki-outline"}`}
                >
                  ⏳ પેમેન્ટ બાકી
                </button>
              </div>

              <div className="grid-equal-2" style={{ gap: "0.6rem" }}>
                <div className="form-group" style={{ marginBottom: "0.4rem" }}>
                  <label className="form-label">રોકડ (Cash)</label>
                  <input type="number" className="form-input" name="cashAmount" value={paymentData.cashAmount} onChange={handlePaymentChange} placeholder="0" />
                </div>
                <div className="form-group" style={{ marginBottom: "0.4rem" }}>
                  <label className="form-label">ચેક (Cheque Amt)</label>
                  <input type="number" className="form-input" name="chequeAmount" value={paymentData.chequeAmount} onChange={handlePaymentChange} placeholder="0" />
                </div>
                <div className="form-group" style={{ marginBottom: "0.4rem" }}>
                  <label className="form-label">ચેક નંબર</label>
                  <input type="tel" inputMode="numeric" pattern="[0-9]*" className="form-input" name="chequeNumber" value={paymentData.chequeNumber} onChange={handlePaymentChange} placeholder="દા.ત. 123456" />
                </div>
                <div className="form-group" style={{ marginBottom: "0.4rem" }}>
                  <label className="form-label">📅 ચેકની તારીખ</label>
                  <input type="date" className="form-input" name="chequeDate" value={paymentData.chequeDate || formData.date} onChange={handlePaymentChange} />
                </div>
                <div className="form-group" style={{ gridColumn: "span 2", marginBottom: "0.4rem" }}>
                  <label className="form-label">બેંકનું નામ (Bank Name)</label>
                  <input type="text" className="form-input" disabled value={voucherSettings.bankName || 'ICICI Bank'} style={{ background: "rgba(0,0,0,0.02)", color: "var(--text-muted)", fontSize: "0.88rem" }} />
                </div>
              </div>

              {/* LIVE PAYMENT STATUS BANNER */}
              {(() => {
                const cashVal = parseFloat(paymentData.cashAmount) || 0;
                const chequeVal = parseFloat(paymentData.chequeAmount) || 0;
                const paidTotal = cashVal + chequeVal;
                const bakiAmt = finalAmount - paidTotal;

                if (bakiAmt > 0) {
                  return (
                    <div style={{ marginTop: "0.75rem", padding: "0.6rem 0.85rem", background: "#fef2f2", border: "1px solid #fca5a5", borderRadius: "8px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.95rem" }}>
                      <span style={{ color: "#dc2626", fontWeight: "600" }}>⏳ પેમેન્ટ બાકી (Payment Due):</span>
                      <strong style={{ color: "#dc2626", fontSize: "1.1rem" }}>₹{bakiAmt.toLocaleString('en-IN')}</strong>
                    </div>
                  );
                } else {
                  return (
                    <div style={{ marginTop: "0.75rem", padding: "0.6rem 0.85rem", background: "#ecfdf5", border: "1px solid #6ee7b7", borderRadius: "8px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.95rem" }}>
                      <span style={{ color: "#059669", fontWeight: "600" }}>✅ પૂર્ણ ચૂકવાયેલ (Full Paid):</span>
                      <strong style={{ color: "#059669", fontSize: "1.1rem" }}>₹{paidTotal.toLocaleString('en-IN')}</strong>
                    </div>
                  );
                }
              })()}

              <button type="submit" className="btn btn-success" style={{ width: "100%", marginTop: "1.5rem" }} disabled={isProcessing}>
                {isProcessing ? "પ્રોસેસિંગ..." : (
                  editingEntry.status === "Completed" 
                    ? "ફેરફારો સેવ કરો (Save Changes)" 
                    : (((parseFloat(paymentData.cashAmount)||0) + (parseFloat(paymentData.chequeAmount)||0) >= finalAmount) ? "પેમેન્ટ સેવ કરો અને ફાઈનલ કરો" : "સેવ કરો (પેમેન્ટ બાકી રહેશે)")
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* REPORT TAB: DESINAMA DAILY REPORT */}
      {activeTab === "report" && (() => {
        const primaryBankName = voucherSettings.bankName || "ICICI Bank";

        const formatYMDtoDMY = (ymd) => ymd ? ymd.split('-').reverse().join('/') : '';
        const reportDateLabel = (!reportDate && !reportEndDate)
          ? 'બધા દિવસો'
          : (reportDate && reportEndDate)
            ? (reportDate === reportEndDate ? formatYMDtoDMY(reportDate) : `${formatYMDtoDMY(reportDate)} થી ${formatYMDtoDMY(reportEndDate)}`)
            : reportDate
              ? `${formatYMDtoDMY(reportDate)} થી`
              : `${formatYMDtoDMY(reportEndDate)} સુધી`;

        // Filter entries for the selected date / range in Report tab
        const reportDayEntries = recentEntries.filter(entry => {
          if (reportDate || reportEndDate) {
            const entryNorm = normalizeToYMD(entry.date, entry.sheetName);
            if (!entryNorm) return false;
            if (reportDate && entryNorm < reportDate) return false;
            if (reportEndDate && entryNorm > reportEndDate) return false;
          }
          if (reportTypeFilter !== "all") {
            const type = entry.purchaseType || entry.sheetName;
            if (type !== reportTypeFilter) return false;
          }
          return true;
        });

        // Calculate totals for Report
        let reportTotalPurchaseAmount = 0;
        let reportTotalWeight = 0;
        let reportTotalCashPaid = 0;
        let reportTotalChequePaid = 0;
        let reportTotalBakiAmount = 0;

        const reportPurchaseList = [];
        const chequeList = [];
        const cashList = [];
        const bakiList = [];

        reportDayEntries.forEach((entry) => {
          const finalAmt = parseFloat(entry.finalAmount) || 0;
          const finalWt = Math.floor(parseFloat(entry.finalWeight) || 0);
          const cashAmt = parseFloat(entry.cashAmount) || 0;
          const chequeAmt = parseFloat(entry.chequeAmount) || 0;
          const paidTotal = cashAmt + chequeAmt;
          const bakiAmt = Math.max(0, finalAmt - paidTotal);

          reportTotalPurchaseAmount += finalAmt;
          reportTotalWeight += finalWt;
          reportTotalCashPaid += cashAmt;
          reportTotalChequePaid += chequeAmt;
          reportTotalBakiAmount += bakiAmt;

          // 1. ખરીદી એન્ટ્રી (Modern Rojmed Row)
          let rateDisplay = '';
          let rateNumeric = parseFloat(entry.purchaseRate) || 0;
          try {
            const parsedItems = entry.itemsJSON
              ? (typeof entry.itemsJSON === 'string' ? JSON.parse(entry.itemsJSON) : entry.itemsJSON)
              : [];
            if (Array.isArray(parsedItems) && parsedItems.length > 0) {
              const rates = parsedItems.map(it => parseFloat(it.purchaseRate) || 0).filter(r => r > 0);
              if (rates.length === 1) {
                rateNumeric = rates[0];
                rateDisplay = Number(rates[0]).toFixed(0);
              } else if (rates.length > 1) {
                const uniqueRates = Array.from(new Set(rates.map(r => Number(r).toFixed(0))));
                rateDisplay = uniqueRates.join(' / ');
                rateNumeric = finalWt > 0 ? Number(((finalAmt / finalWt) * 20).toFixed(2)) : rates[0];
              }
            }
          } catch {}
          if (!rateDisplay && rateNumeric > 0) {
            rateDisplay = Number(rateNumeric).toFixed(0);
          }
          if (!rateDisplay && finalWt > 0 && finalAmt > 0) {
            rateNumeric = Number(((finalAmt / finalWt) * 20).toFixed(2));
            rateDisplay = Number(rateNumeric).toFixed(0);
          }

          reportPurchaseList.push({
            id: entry.id || entry.voucherId,
            voucherId: entry.voucherId,
            dateDMY: (() => {
              const ymd = normalizeToYMD(entry.date, entry.sheetName, entry.dailyPurchaseId);
              return ymd ? ymd.split('-').reverse().join('/') : (entry.date || '');
            })(),
            purchaseType: entry.purchaseType || entry.sheetName,
            farmerName: entry.farmerName,
            villageName: entry.villageName,
            mobileNumber: entry.mobileNumber,
            variety: entry.variety,
            finalWeight: finalWt,
            purchaseRate: rateNumeric,
            rateDisplay,
            finalAmount: finalAmt,
            cashAmount: cashAmt,
            chequeAmount: chequeAmt,
            chequeNumber: entry.chequeNumber || '',
            chequeDate: entry.chequeDate || '',
            bakiAmount: bakiAmt,
            rawEntry: entry
          });

          // 2. શ્રી ICICI/બેંક ખાતે જમા (ચેક ચૂકવણી)
          if (chequeAmt > 0) {
            chequeList.push({
              voucherId: entry.voucherId,
              farmerName: entry.farmerName,
              villageName: entry.villageName,
              chequeNumber: entry.chequeNumber,
              chequeDate: entry.chequeDate || entry.date || "",
              bankName: entry.bankName || primaryBankName,
              amount: chequeAmt,
              rawEntry: entry
            });
          }

          // 3. શ્રી રોકડ ખાતે જમા (રોકડ ચૂકવણી)
          if (cashAmt > 0) {
            cashList.push({
              voucherId: entry.voucherId,
              farmerName: entry.farmerName,
              villageName: entry.villageName,
              amount: cashAmt,
              rawEntry: entry
            });
          }

          // 4. શ્રી પેમેન્ટ બાકી ખાતે જમા (પાર્ટી ખાતે બાકી)
          if (bakiAmt > 0) {
            bakiList.push({
              voucherId: entry.voucherId,
              farmerName: entry.farmerName,
              villageName: entry.villageName,
              mobileNumber: entry.mobileNumber,
              amount: bakiAmt,
              rawEntry: entry
            });
          }
        });

        const totalJamaAmount = reportTotalCashPaid + reportTotalChequePaid + reportTotalBakiAmount;
        const reportDalo = reportTotalWeight > 0 
          ? ((reportTotalPurchaseAmount / reportTotalWeight) * 20).toFixed(2) 
          : "0.00";

        // Group reportDayEntries by date for Day-Wise Purchase Summary
        const dayWiseMap = {};
        reportDayEntries.forEach((entry) => {
          const ymd = normalizeToYMD(entry.date, entry.sheetName, entry.dailyPurchaseId) || 'Unknown';
          if (!dayWiseMap[ymd]) {
            dayWiseMap[ymd] = {
              dateYMD: ymd,
              dateDMY: ymd !== 'Unknown' ? ymd.split('-').reverse().join('/') : '—',
              billCount: 0,
              apmcCount: 0,
              directCount: 0,
              totalWeightKg: 0,
              totalAmount: 0,
              totalCash: 0,
              totalCheque: 0,
              totalBaki: 0,
            };
          }
          const grp = dayWiseMap[ymd];
          const finalAmt = parseFloat(entry.finalAmount) || 0;
          const finalWt = Math.floor(parseFloat(entry.finalWeight) || 0);
          const cashAmt = parseFloat(entry.cashAmount) || 0;
          const chequeAmt = parseFloat(entry.chequeAmount) || 0;
          const bakiAmt = Math.max(0, finalAmt - (cashAmt + chequeAmt));
          const pType = entry.purchaseType || entry.sheetName;

          grp.billCount += 1;
          if (pType === 'APMC') grp.apmcCount += 1;
          else grp.directCount += 1;
          grp.totalWeightKg += finalWt;
          grp.totalAmount += finalAmt;
          grp.totalCash += cashAmt;
          grp.totalCheque += chequeAmt;
          grp.totalBaki += bakiAmt;
        });
        const dayWiseRows = Object.values(dayWiseMap).sort((a, b) => b.dateYMD.localeCompare(a.dateYMD));

        const handleExportDayWiseExcel = async () => {
          if (dayWiseRows.length === 0) {
            alert("એક્સપોર્ટ કરવા માટે કોઈ ડેટા નથી.");
            return;
          }
          const XLSX = await import("xlsx");
          const rows = dayWiseRows.map((r, idx) => ({
            "ક્રમ": idx + 1,
            "તારીખ": r.dateDMY,
            "કુલ બિલ": r.billCount,
            "APMC બિલ": r.apmcCount,
            "Direct બિલ": r.directCount,
            "કુલ વજન (કિલો)": r.totalWeightKg,
            "મણ (૨૦ kg)": Number((r.totalWeightKg / 20).toFixed(1)),
            "દળો (₹/૨૦kg)": r.totalWeightKg > 0 ? Number(((r.totalAmount / r.totalWeightKg) * 20).toFixed(2)) : 0,
            "રોકડ (₹)": r.totalCash,
            "ચેક (₹)": r.totalCheque,
            "બાકી (₹)": r.totalBaki,
            "કુલ ખરીદી રકમ (₹)": r.totalAmount,
          }));
          rows.push({
            "ક્રમ": "",
            "તારીખ": `કુલ (${dayWiseRows.length} દિવસ)`,
            "કુલ બિલ": reportDayEntries.length,
            "APMC બિલ": dayWiseRows.reduce((s, r) => s + r.apmcCount, 0),
            "Direct બિલ": dayWiseRows.reduce((s, r) => s + r.directCount, 0),
            "કુલ વજન (કિલો)": reportTotalWeight,
            "મણ (૨૦ kg)": Number((reportTotalWeight / 20).toFixed(1)),
            "દળો (₹/૨૦kg)": Number(reportDalo),
            "રોકડ (₹)": reportTotalCashPaid,
            "ચેક (₹)": reportTotalChequePaid,
            "બાકી (₹)": reportTotalBakiAmount,
            "કુલ ખરીદી રકમ (₹)": reportTotalPurchaseAmount,
          });
          const ws = XLSX.utils.json_to_sheet(rows);
          ws['!cols'] = [
            { wch: 6 }, { wch: 13 }, { wch: 9 }, { wch: 10 }, { wch: 10 },
            { wch: 15 }, { wch: 12 }, { wch: 13 }, { wch: 12 }, { wch: 13 }, { wch: 12 }, { wch: 18 }
          ];
          const wb = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(wb, ws, "Day Wise Purchase");
          XLSX.writeFile(wb, `DayWise_Purchase_${reportDate || 'All'}_to_${reportEndDate || 'All'}.xlsx`);
        };

        const rojmedFilteredRows = reportPurchaseList.filter((item) => {
          if (reportPaymentFilter === 'cheque') return item.chequeAmount > 0;
          if (reportPaymentFilter === 'cash') return item.cashAmount > 0;
          if (reportPaymentFilter === 'baki') return item.bakiAmount > 0;
          return true;
        });

        const handleExportRojmedExcel = async () => {
          if (rojmedFilteredRows.length === 0) {
            alert("એક્સપોર્ટ કરવા માટે કોઈ એન્ટ્રી નથી.");
            return;
          }
          const XLSX = await import("xlsx");
          const rows = rojmedFilteredRows.map((item, idx) => ({
            "ક્રમ": idx + 1,
            "તારીખ": item.dateDMY,
            "વાઉચર નં.": `#${item.voucherId}`,
            "પ્રકાર": item.purchaseType === 'APMC' ? 'APMC' : 'Direct',
            "ખેડૂતનું નામ": item.farmerName || '',
            "ગામ": item.villageName || '',
            "કિલો": item.finalWeight,
            "ભાવ (₹/૨૦kg)": Number(item.purchaseRate) || 0,
            "કુલ રૂપિયા (₹)": item.finalAmount,
            "ચેક પેમેન્ટ (₹)": item.chequeAmount,
            "ચેક નં.": item.chequeNumber || '',
            "રોકડ પેમેન્ટ (₹)": item.cashAmount,
            "બાકી (₹)": item.bakiAmount,
          }));
          rows.push({
            "ક્રમ": "",
            "તારીખ": "કુલ",
            "વાઉચર નં.": `${rojmedFilteredRows.length} બિલ`,
            "પ્રકાર": "",
            "ખેડૂતનું નામ": "",
            "ગામ": "",
            "કિલો": rojmedFilteredRows.reduce((s, x) => s + x.finalWeight, 0),
            "ભાવ (₹/૨૦kg)": Number(reportDalo),
            "કુલ રૂપિયા (₹)": rojmedFilteredRows.reduce((s, x) => s + x.finalAmount, 0),
            "ચેક પેમેન્ટ (₹)": rojmedFilteredRows.reduce((s, x) => s + x.chequeAmount, 0),
            "ચેક નં.": "",
            "રોકડ પેમેન્ટ (₹)": rojmedFilteredRows.reduce((s, x) => s + x.cashAmount, 0),
            "બાકી (₹)": rojmedFilteredRows.reduce((s, x) => s + x.bakiAmount, 0),
          });
          const ws = XLSX.utils.json_to_sheet(rows);
          ws['!cols'] = [
            { wch: 6 }, { wch: 12 }, { wch: 11 }, { wch: 8 }, { wch: 24 }, { wch: 14 },
            { wch: 10 }, { wch: 13 }, { wch: 15 }, { wch: 15 }, { wch: 10 }, { wch: 15 }, { wch: 12 }
          ];
          const wb = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(wb, ws, "Dainik Rojmed");
          XLSX.writeFile(wb, `Dainik_Rojmed_${reportDate || 'All'}.xlsx`);
        };

        const handlePrintReport = () => {
          const style = document.createElement('style');
          style.id = 'report-print-style';
          style.innerHTML = `
            @media print {
              @page { 
                size: A4 portrait !important; 
                margin: 6mm !important; 
              }
              html, body, .app-container, .main-content {
                width: 100% !important;
                max-width: 100% !important;
                min-width: 100% !important;
                margin: 0 !important;
                padding: 0 !important;
                background: #ffffff !important;
                height: auto !important;
                overflow: visible !important;
              }
              body * { 
                visibility: hidden !important; 
              }
              #chopdo-print-area, #chopdo-print-area * { 
                visibility: visible !important; 
              }
              #chopdo-print-area {
                position: absolute !important;
                left: 0 !important;
                top: 0 !important;
                width: 100% !important;
                max-width: 100% !important;
                min-width: 100% !important;
                border: 1.5px solid #000 !important;
                border-radius: 4px !important;
                box-shadow: none !important;
                margin: 0 !important;
                padding: 0 !important;
                background: #ffffff !important;
              }
              .chopdo-grid {
                display: grid !important;
                grid-template-columns: 1fr 1fr !important;
              }
              .chopdo-col-jama {
                border-right: 2px solid #000 !important;
                border-bottom: none !important;
                background: transparent !important;
              }
              .chopdo-col-udhar {
                background: transparent !important;
              }
              .chopdo-table td, .chopdo-table th {
                padding: 3px 5px !important;
                font-size: 11px !important;
              }
              .hide-on-print { 
                display: none !important; 
              }
            }
          `;
          document.head.appendChild(style);
          window.print();
          setTimeout(() => {
            const el = document.getElementById('report-print-style');
            if (el) el.remove();
          }, 1500);
        };

        const handleShareReportWhatsApp = () => {
          const dmy = reportDateLabel;
          let text = `🌾 *${voucherSettings.firmName || "દર્શન સીડ્સ"} - દૈનિક રોજમેળ* 🌾\n`;
          text += `📅 *તારીખ:* ${dmy}\n`;
          text += `--------------------------------\n`;
          text += `🟢 *જમા પક્ષ:*\n`;
          text += `🏦 *શ્રી ${primaryBankName} (ચેક):* ₹${reportTotalChequePaid.toLocaleString('en-IN')}\n`;
          text += `💵 *શ્રી રોકડ ખાતે:* ₹${reportTotalCashPaid.toLocaleString('en-IN')}\n`;
          if (reportTotalBakiAmount > 0) {
            text += `⏳ *બાકી પેમેન્ટ:* ₹${reportTotalBakiAmount.toLocaleString('en-IN')}\n`;
          }
          text += `*કુલ જમા રકમ:* ₹${totalJamaAmount.toLocaleString('en-IN')}\n`;
          text += `--------------------------------\n`;
          text += `🔴 *ઉધાર પક્ષ:*\n`;
          text += `🌾 *શ્રી મગફળી ખરીદ ખાતે:* ₹${reportTotalPurchaseAmount.toLocaleString('en-IN')} (${reportTotalWeight.toFixed(2)} કિલો / ${(reportTotalWeight/20).toFixed(1)} મણ) | *દળો:* ₹${reportDalo}/૨૦kg\n`;
          text += `--------------------------------\n`;
          text += `⚖️ *મેળ:* સરભર છે (₹${totalJamaAmount.toLocaleString('en-IN')})\n`;
          text += `--------------------------------\n`;

          if (bakiList.length > 0) {
            text += `\n⚠️ *બાકી પેમેન્ટ યાદી (${bakiList.length} પાર્ટી):*\n`;
            bakiList.forEach((item, i) => {
              text += `${i + 1}. *શ્રી ${item.farmerName} ખાતે જમા* ${item.villageName ? `(${item.villageName})` : ''} - *₹${item.amount.toLocaleString('en-IN')}* (બિલ #${item.voucherId}${item.mobileNumber ? `, મો. ${item.mobileNumber}` : ''})\n`;
            });
            text += `--------------------------------\n`;
          }

          const encoded = encodeURIComponent(text);
          window.open(`https://api.whatsapp.com/send?text=${encoded}`, '_blank');
        };

        return (
          <div className="animate-fade-in" style={{ padding: 0 }}>
            {/* CONTROL BAR (HIDDEN ON PRINT) */}
            <div className="hide-on-print" style={{ marginBottom: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.6rem" }}>
                <div>
                  <h2 style={{ color: "var(--primary)", margin: 0, fontSize: "1.3rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <FileText size={22} /> {reportSubTab === "daywise" ? "તારીખવાર ખરીદી રિપોર્ટ (Day-Wise)" : "દૈનિક રોજમેળ (ચોપડા મેળ)"}
                  </h2>
                  <p style={{ color: "var(--text-muted)", margin: "2px 0 0 0", fontSize: "0.82rem" }}>
                    {reportSubTab === "daywise"
                      ? "કઈ તારીખે કેટલા કિલો ખરીદી અને કેટલા રૂપિયા થયા — તારીખ પર ક્લિક કરવાથી તે દિવસનું રોજમેળ ખૂલશે"
                      : "તારીખ, વાઉચર નં., ખેડૂતનું નામ, કિલો, ભાવ, કુલ રૂપિયા, ચેક અને રોકડ પેમેન્ટ રજીસ્ટર"}
                  </p>
                </div>

                {/* SUBTABS & ACTION BUTTONS */}
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
                  <button
                    type="button"
                    onClick={() => setReportSubTab("rojmed")}
                    className={`btn ${reportSubTab === "rojmed" ? "btn-primary" : "btn-outline"}`}
                    style={{ padding: "0.45rem 0.8rem", fontSize: "0.85rem" }}
                  >
                    📒 દૈનિક રોજમેળ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReportSubTab("daywise");
                      if (reportDate && reportDate === reportEndDate) {
                        setReportDate("");
                        setReportEndDate("");
                      }
                    }}
                    className={`btn ${reportSubTab === "daywise" ? "btn-primary" : "btn-outline"}`}
                    style={{ padding: "0.45rem 0.8rem", fontSize: "0.85rem" }}
                  >
                    📅 તારીખવાર ખરીદી
                  </button>

                  {reportSubTab === "daywise" ? (
                    <button
                      type="button"
                      onClick={handleExportDayWiseExcel}
                      className="btn btn-outline"
                      style={{ display: "flex", alignItems: "center", gap: "0.4rem", padding: "0.45rem 0.8rem", fontSize: "0.85rem", borderColor: "#059669", color: "#059669" }}
                      title="Excel ડાઉનલોડ કરો"
                    >
                      <Download size={15} /> Excel (XLS)
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={handleExportRojmedExcel}
                        className="btn btn-outline"
                        style={{ display: "flex", alignItems: "center", gap: "0.4rem", padding: "0.45rem 0.8rem", fontSize: "0.85rem", borderColor: "#059669", color: "#059669" }}
                        title="Excel ડાઉનલોડ કરો"
                      >
                        <Download size={15} /> Excel
                      </button>
                      <button
                        type="button"
                        onClick={handleShareReportWhatsApp}
                        className="btn btn-outline"
                        style={{ display: "flex", alignItems: "center", gap: "0.4rem", padding: "0.45rem 0.8rem", fontSize: "0.85rem", borderColor: "#059669", color: "#059669" }}
                        title="WhatsApp પર શેર કરો"
                      >
                        <Share2 size={15} /> WhatsApp
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={handlePrintReport}
                    className="btn btn-primary"
                    style={{ display: "flex", alignItems: "center", gap: "0.4rem", padding: "0.45rem 0.8rem", fontSize: "0.85rem" }}
                    title="પ્રિન્ટ કરો"
                  >
                    <Printer size={15} /> {reportSubTab === "daywise" ? "પ્રિન્ટ રિપોર્ટ" : "પ્રિન્ટ રોજમેળ"}
                  </button>
                </div>
              </div>

              {/* FILTERS ROW */}
              <div className="glass-panel" style={{ padding: "0.65rem 0.9rem", borderRadius: "10px", display: "flex", flexWrap: "wrap", gap: "0.6rem", alignItems: "center", justifyContent: "space-between" }}>
                {/* DATE SELECTOR */}
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
                  <span style={{ fontSize: "0.85rem", fontWeight: "700", color: "var(--text-muted)" }}>તારીખ:</span>
                  <input
                    type="date"
                    className="form-input filter-date"
                    value={reportDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setReportDate(val);
                      if (val && reportEndDate && val > reportEndDate) {
                        setReportEndDate(val);
                      }
                    }}
                    title="શરૂઆતની તારીખ (From)"
                    style={{ padding: "0.35rem 0.5rem", fontSize: "0.88rem", width: "auto" }}
                  />
                  <span style={{ fontSize: "0.82rem", fontWeight: "600", color: "var(--text-muted)" }}>થી</span>
                  <input
                    type="date"
                    className="form-input filter-date"
                    value={reportEndDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setReportEndDate(val);
                      if (val && reportDate && val < reportDate) {
                        setReportDate(val);
                      }
                    }}
                    title="અંતિમ તારીખ (To)"
                    style={{ padding: "0.35rem 0.5rem", fontSize: "0.88rem", width: "auto" }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const today = new Date();
                      const todayStr = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
                      setReportDate(todayStr);
                      setReportEndDate(todayStr);
                    }}
                    className="btn btn-outline"
                    style={{ padding: "0.35rem 0.6rem", fontSize: "0.8rem" }}
                  >
                    આજે
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const yest = new Date();
                      yest.setDate(yest.getDate() - 1);
                      const yestStr = yest.getFullYear() + '-' + String(yest.getMonth() + 1).padStart(2, '0') + '-' + String(yest.getDate()).padStart(2, '0');
                      setReportDate(yestStr);
                      setReportEndDate(yestStr);
                    }}
                    className="btn btn-outline"
                    style={{ padding: "0.35rem 0.6rem", fontSize: "0.8rem" }}
                  >
                    ગઈકાલે
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReportDate("");
                      setReportEndDate("");
                    }}
                    className="btn btn-outline"
                    style={{ padding: "0.35rem 0.6rem", fontSize: "0.8rem" }}
                  >
                    બધા દિવસો
                  </button>
                </div>

                {/* TYPE & PAYMENT FILTERS */}
                <div style={{ display: "flex", gap: "0.4rem", alignItems: "center", flexWrap: "wrap" }}>
                  <select
                    value={reportTypeFilter}
                    onChange={(e) => setReportTypeFilter(e.target.value)}
                    className="form-input"
                    style={{ padding: "0.35rem 0.5rem", fontSize: "0.85rem", width: "auto" }}
                  >
                    <option value="all">બધા પ્રકાર (APMC + Direct)</option>
                    <option value="APMC">🏢 ફક્ત APMC</option>
                    <option value="Direct">🚜 ફક્ત Direct</option>
                  </select>

                  <select
                    value={reportPaymentFilter}
                    onChange={(e) => setReportPaymentFilter(e.target.value)}
                    className="form-input"
                    style={{ padding: "0.35rem 0.5rem", fontSize: "0.85rem", width: "auto", borderColor: reportPaymentFilter === 'baki' ? 'var(--danger)' : '' }}
                  >
                    <option value="all">તમામ પેમેન્ટ સ્થિતિ</option>
                    <option value="baki">⏳ ફક્ત પેમેન્ટ બાકી વાળા ({bakiList.length})</option>
                    <option value="cheque">🏦 ફક્ત ચેક વાળા ({chequeList.length})</option>
                    <option value="cash">💵 ફક્ત રોકડ વાળા ({cashList.length})</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => fetchRecentEntries(false)}
                    className="btn btn-outline"
                    style={{ padding: "0.35rem 0.6rem", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "0.3rem" }}
                    title="રિફ્રેશ કરો"
                  >
                    <RefreshCw size={14} />
                  </button>
                </div>
              </div>
            </div>

            {/* CHOPDO CONTAINER */}
            <div className="chopdo-container" id="chopdo-print-area" style={{ border: "2px solid #1e293b" }}>
              {/* CHOPDO HEADER */}
              <div className="chopdo-header" style={{ background: "linear-gradient(to bottom, #fef9c3, #fef3c7)", borderBottom: "2px solid #1e293b", justifyContent: "center", textAlign: "center", flexDirection: "column", gap: "2px", padding: "0.6rem 1rem" }}>
                <div style={{ fontSize: "1.02rem", fontWeight: "800", color: "#0f172a" }}>
                  ॥ શ્રી ગણેશાય નમઃ ॥ &nbsp; 🌾 {voucherSettings.firmName || "દર્શન સીડ્સ ઇન્ડસ્ટ્રીઝ"} &nbsp; — &nbsp; {reportSubTab === "daywise" ? "તારીખવાર ખરીદી" : "દૈનિક રોજમેળ"} ({reportDateLabel}) &nbsp; [કુલ બિલ: {reportDayEntries.length}]
                </div>
              </div>

              {reportDayEntries.length === 0 ? (
                <div style={{ padding: "3rem 1.5rem", textAlign: "center", color: "var(--text-muted)" }}>
                  <p style={{ fontSize: "1.05rem", marginBottom: "0.5rem" }}>આ તારીખે કોઈ ખરીદી કે પેમેન્ટ એન્ટ્રી મળી નથી.</p>
                  <button
                    type="button"
                    onClick={() => {
                      const today = new Date();
                      const todayStr = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
                      setReportDate(todayStr);
                      setReportEndDate(todayStr);
                    }}
                    className="btn btn-primary"
                    style={{ marginTop: "0.5rem" }}
                  >
                    આજની તારીખ જુઓ
                  </button>
                </div>
              ) : reportSubTab === "daywise" ? (
                <div style={{ padding: "0.75rem", background: "#ffffff" }}>
                  <div className="hide-on-print" style={{ marginBottom: "0.6rem", fontSize: "0.84rem", color: "#1e40af", background: "#eff6ff", padding: "0.5rem 0.75rem", borderRadius: "8px", border: "1px solid #bfdbfe", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
                    <span>💡 કોઈપણ તારીખ પર ક્લિક કરવાથી તે તારીખનું <strong>દૈનિક રોજમેળ</strong> પેજ ખૂલી જશે.</span>
                    <strong>કુલ દિવસો: {dayWiseRows.length} | કુલ વજન: {reportTotalWeight.toLocaleString('en-IN')} kg ({(reportTotalWeight / 20).toFixed(1)} મણ) | કુલ રકમ: ₹{reportTotalPurchaseAmount.toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="table-responsive" style={{ overflowX: "auto" }}>
                    <table className="chopdo-table" style={{ width: "100%", borderCollapse: "collapse", background: "#fff" }}>
                      <thead>
                        <tr style={{ background: "#f8fafc" }}>
                          <th>તારીખ (રોજમેળ માટે ક્લિક કરો)</th>
                          <th style={{ textAlign: "center" }}>બિલ</th>
                          <th style={{ textAlign: "right" }}>ખરીદી વજન (કિલો / મણ)</th>
                          <th style={{ textAlign: "right" }}>સરેરાશ દળો</th>
                          <th style={{ textAlign: "right" }}>રોકડ / ચેક / બાકી (₹)</th>
                          <th style={{ textAlign: "right" }}>કુલ રકમ (₹)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dayWiseRows.map((r) => {
                          const dalo = r.totalWeightKg > 0 ? ((r.totalAmount / r.totalWeightKg) * 20).toFixed(2) : "0.00";
                          return (
                            <tr key={r.dateYMD} style={{ borderBottom: "1px solid #e2e8f0" }}>
                              <td>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (r.dateYMD !== 'Unknown') {
                                      setReportDate(r.dateYMD);
                                      setReportEndDate(r.dateYMD);
                                      setReportSubTab("rojmed");
                                    }
                                  }}
                                  style={{
                                    background: "#eff6ff",
                                    border: "1px solid #bfdbfe",
                                    borderRadius: "6px",
                                    padding: "4px 10px",
                                    color: "#1d4ed8",
                                    fontWeight: "800",
                                    fontSize: "0.9rem",
                                    cursor: "pointer",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "5px"
                                  }}
                                  title="આ તારીખનું દૈનિક રોજમેળ ખોલો"
                                >
                                  📅 {r.dateDMY} →
                                </button>
                              </td>
                              <td style={{ textAlign: "center" }}>
                                <div style={{ fontWeight: "800" }}>{r.billCount}</div>
                                <div style={{ fontSize: "0.72rem", color: "#64748b" }}>
                                  {r.apmcCount > 0 ? `APMC:${r.apmcCount}` : ''}{r.apmcCount > 0 && r.directCount > 0 ? ' | ' : ''}{r.directCount > 0 ? `Dir:${r.directCount}` : ''}
                                </div>
                              </td>
                              <td style={{ textAlign: "right" }}>
                                <strong style={{ color: "#15803d", fontSize: "0.95rem" }}>{r.totalWeightKg.toLocaleString('en-IN')} kg</strong>
                                <div style={{ fontSize: "0.75rem", color: "#64748b" }}>({(r.totalWeightKg / 20).toFixed(1)} મણ)</div>
                              </td>
                              <td style={{ textAlign: "right", fontWeight: "700", color: "#b45309" }}>
                                ₹{dalo}
                              </td>
                              <td style={{ textAlign: "right", fontSize: "0.78rem", color: "#475569" }}>
                                {r.totalCash > 0 && <div>રોકડ: ₹{r.totalCash.toLocaleString('en-IN')}</div>}
                                {r.totalCheque > 0 && <div>ચેક: ₹{r.totalCheque.toLocaleString('en-IN')}</div>}
                                {r.totalBaki > 0 && <div style={{ color: "#dc2626", fontWeight: "700" }}>બાકી: ₹{r.totalBaki.toLocaleString('en-IN')}</div>}
                              </td>
                              <td style={{ textAlign: "right", fontWeight: "900", color: "#0f172a", fontSize: "0.98rem" }}>
                                ₹{r.totalAmount.toLocaleString('en-IN')}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr style={{ background: "#fef9c3", fontWeight: "900", borderTop: "2px solid #1e293b" }}>
                          <td>કુલ ({dayWiseRows.length} દિવસ)</td>
                          <td style={{ textAlign: "center" }}>{reportDayEntries.length}</td>
                          <td style={{ textAlign: "right", color: "#15803d" }}>
                            {reportTotalWeight.toLocaleString('en-IN')} kg
                            <div style={{ fontSize: "0.75rem", color: "#475569" }}>({(reportTotalWeight / 20).toFixed(1)} મણ)</div>
                          </td>
                          <td style={{ textAlign: "right", color: "#b45309" }}>₹{reportDalo}</td>
                          <td style={{ textAlign: "right", fontSize: "0.78rem" }}>
                            રોકડ: ₹{reportTotalCashPaid.toLocaleString('en-IN')} | ચેક: ₹{reportTotalChequePaid.toLocaleString('en-IN')}
                            {reportTotalBakiAmount > 0 && <div style={{ color: "#dc2626" }}>બાકી: ₹{reportTotalBakiAmount.toLocaleString('en-IN')}</div>}
                          </td>
                          <td style={{ textAlign: "right", color: "#b91c1c", fontSize: "1.05rem" }}>
                            ₹{reportTotalPurchaseAmount.toLocaleString('en-IN')}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              ) : (
                <div style={{ padding: "0.75rem", background: "#ffffff" }}>
                  {/* MODERN SINGLE-LINE ROJMED TABLE */}
                  {(() => {
                    const rowWtSum = rojmedFilteredRows.reduce((s, r) => s + r.finalWeight, 0);
                    const rowAmtSum = rojmedFilteredRows.reduce((s, r) => s + r.finalAmount, 0);
                    const rowChqSum = rojmedFilteredRows.reduce((s, r) => s + r.chequeAmount, 0);
                    const rowCashSum = rojmedFilteredRows.reduce((s, r) => s + r.cashAmount, 0);
                    const rowBakiSum = rojmedFilteredRows.reduce((s, r) => s + r.bakiAmount, 0);
                    const rowDalo = rowWtSum > 0 ? ((rowAmtSum / rowWtSum) * 20).toFixed(2) : "0.00";

                    return (
                      <>
                        <div className="table-responsive" style={{ overflowX: "auto" }}>
                          <table className="chopdo-table" style={{ width: "100%", borderCollapse: "collapse", background: "#fff", fontSize: "0.85rem" }}>
                            <thead>
                              <tr style={{ background: "#f1f5f9", borderBottom: "2px solid #1e293b" }}>
                                <th style={{ textAlign: "center", width: "36px" }}>#</th>
                                <th style={{ whiteSpace: "nowrap" }}>તારીખ</th>
                                <th style={{ whiteSpace: "nowrap" }}>વાઉચર નં.</th>
                                <th>ખેડૂતનું નામ</th>
                                <th style={{ textAlign: "right", whiteSpace: "nowrap" }}>કિલો</th>
                                <th style={{ textAlign: "right", whiteSpace: "nowrap" }}>ભાવ</th>
                                <th style={{ textAlign: "right", whiteSpace: "nowrap" }}>રૂપિયા (₹)</th>
                                <th style={{ textAlign: "right", whiteSpace: "nowrap" }}>ચેક પેમેન્ટ (₹)</th>
                                <th style={{ textAlign: "right", whiteSpace: "nowrap" }}>રોકડ પેમેન્ટ (₹)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {rojmedFilteredRows.length === 0 ? (
                                <tr>
                                  <td colSpan={9} style={{ textAlign: "center", padding: "2rem", color: "#64748b" }}>
                                    આ ફિલ્ટરમાં કોઈ એન્ટ્રી મળી નથી.
                                  </td>
                                </tr>
                              ) : (
                                rojmedFilteredRows.map((item, idx) => (
                                  <tr key={item.id || idx} style={{ borderBottom: "1px solid #e2e8f0", background: item.bakiAmount > 0 ? "#fff5f5" : idx % 2 === 1 ? "#f8fafc" : "#ffffff" }}>
                                    <td style={{ textAlign: "center", color: "#64748b", fontWeight: "600" }}>{idx + 1}</td>
                                    <td style={{ whiteSpace: "nowrap", fontSize: "0.82rem", color: "#334155" }}>{item.dateDMY}</td>
                                    <td style={{ whiteSpace: "nowrap" }}>
                                      <strong style={{ color: "#0f172a" }}>#{item.voucherId}</strong>
                                      <span style={{ marginLeft: "5px", fontSize: "0.68rem", padding: "1px 5px", borderRadius: "4px", background: item.purchaseType === 'APMC' ? '#e0f2fe' : '#fef3c7', color: item.purchaseType === 'APMC' ? '#0369a1' : '#b45309', fontWeight: "700" }}>
                                        {item.purchaseType === 'APMC' ? 'APMC' : 'Dir'}
                                      </span>
                                    </td>
                                    <td style={{ fontWeight: "700", color: "#0f172a" }}>
                                      {item.farmerName}
                                      {item.villageName && <span style={{ fontWeight: "normal", fontSize: "0.75rem", color: "#64748b" }}> ({item.villageName})</span>}
                                    </td>
                                    <td style={{ textAlign: "right", fontWeight: "800", color: "#15803d", whiteSpace: "nowrap" }}>
                                      {item.finalWeight.toLocaleString('en-IN')}
                                    </td>
                                    <td style={{ textAlign: "right", fontWeight: "600", color: "#475569", whiteSpace: "nowrap" }}>
                                      {item.rateDisplay || '—'}
                                    </td>
                                    <td style={{ textAlign: "right", fontWeight: "800", color: "#0f172a", whiteSpace: "nowrap" }}>
                                      ₹{item.finalAmount.toLocaleString('en-IN')}
                                    </td>
                                    <td style={{ textAlign: "right", whiteSpace: "nowrap", color: "#1d4ed8", fontWeight: item.chequeAmount > 0 ? "700" : "400" }}>
                                      {item.chequeAmount > 0 ? (
                                        <>
                                          ₹{item.chequeAmount.toLocaleString('en-IN')}
                                          {item.chequeNumber && <span style={{ fontSize: "0.7rem", color: "#64748b", marginLeft: "4px" }}>(#{item.chequeNumber})</span>}
                                        </>
                                      ) : '—'}
                                    </td>
                                    <td style={{ textAlign: "right", whiteSpace: "nowrap", color: "#059669", fontWeight: item.cashAmount > 0 ? "700" : "400" }}>
                                      {item.cashAmount > 0 ? `₹${item.cashAmount.toLocaleString('en-IN')}` : '—'}
                                      {item.bakiAmount > 0 && (
                                        <span style={{ marginLeft: "5px", fontSize: "0.72rem", color: "#dc2626", fontWeight: "800", background: "#fee2e2", padding: "1px 5px", borderRadius: "4px" }}>
                                          બાકી ₹{item.bakiAmount.toLocaleString('en-IN')}
                                        </span>
                                      )}
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                            <tfoot>
                              <tr style={{ background: "#fef9c3", fontWeight: "900", borderTop: "2px solid #1e293b" }}>
                                <td colSpan={4} style={{ textAlign: "right" }}>કુલ ({rojmedFilteredRows.length} બિલ):</td>
                                <td style={{ textAlign: "right", color: "#15803d", whiteSpace: "nowrap" }}>
                                  {rowWtSum.toLocaleString('en-IN')} kg
                                  <div style={{ fontSize: "0.7rem", color: "#475569" }}>({(rowWtSum / 20).toFixed(1)} મણ)</div>
                                </td>
                                <td style={{ textAlign: "right", color: "#b45309", whiteSpace: "nowrap" }}>₹{rowDalo}</td>
                                <td style={{ textAlign: "right", color: "#b91c1c", whiteSpace: "nowrap", fontSize: "0.98rem" }}>₹{rowAmtSum.toLocaleString('en-IN')}</td>
                                <td style={{ textAlign: "right", color: "#1d4ed8", whiteSpace: "nowrap" }}>₹{rowChqSum.toLocaleString('en-IN')}</td>
                                <td style={{ textAlign: "right", color: "#059669", whiteSpace: "nowrap" }}>
                                  ₹{rowCashSum.toLocaleString('en-IN')}
                                  {rowBakiSum > 0 && (
                                    <div style={{ fontSize: "0.72rem", color: "#dc2626" }}>બાકી: ₹{rowBakiSum.toLocaleString('en-IN')}</div>
                                  )}
                                </td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>

                        {/* SUMMARY BAR */}
                        <div className="chopdo-talo-bar" style={{ marginTop: "0.75rem" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", fontSize: "0.86rem" }}>
                            <span>🌾 કુલ ખરીદી: <strong>₹{rowAmtSum.toLocaleString('en-IN')}</strong></span>
                            <span style={{ color: "#1d4ed8" }}>🏦 ચેક: <strong>₹{rowChqSum.toLocaleString('en-IN')}</strong></span>
                            <span style={{ color: "#059669" }}>💵 રોકડ: <strong>₹{rowCashSum.toLocaleString('en-IN')}</strong></span>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                            <span style={{ background: "#fef3c7", color: "#b45309", padding: "2px 8px", borderRadius: "8px", fontWeight: "800", fontSize: "0.82rem", border: "1px solid #fde68a" }}>
                              સરેરાશ દળો: ₹{rowDalo}/૨૦kg
                            </span>
                            {rowBakiSum > 0 ? (
                              <span style={{ padding: "2px 8px", background: "#fef2f2", border: "1px solid #fca5a5", borderRadius: "12px", color: "#dc2626", fontWeight: "bold", fontSize: "0.8rem" }}>
                                ⚠️ બાકી: ₹{rowBakiSum.toLocaleString('en-IN')}
                              </span>
                            ) : (
                              <span style={{ padding: "2px 8px", background: "#dcfce7", border: "1px solid #86efac", borderRadius: "12px", color: "#166534", fontWeight: "bold", fontSize: "0.8rem" }}>
                                ✅ તમામ પેમેન્ટ પૂર્ણ
                              </span>
                            )}
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* PAYMENT & RECEIPT MODULE */}
      {activeTab === "payment" && (() => {
        // Compute unpaid purchase bills for the quick pay subtab
        const unpaidPurchases = recentEntries.filter(entry => {
          const finalAmt = parseFloat(entry.finalAmount) || 0;
          const cashAmt = parseFloat(entry.cashAmount) || 0;
          const chequeAmt = parseFloat(entry.chequeAmount) || 0;
          return (finalAmt - (cashAmt + chequeAmt)) > 0;
        });

        // Compute unique farmer / party names for autocomplete
        const uniqueFarmers = Array.from(new Set([
          ...recentEntries.map(e => e.farmerName),
          ...paymentsList.map(p => p.partyName)
        ].filter(Boolean)));

        // Filter payments in history tab
        const filteredPayments = paymentsList.filter(p => {
          if (paymentFilterType !== "all" && p.paymentType !== paymentFilterType) return false;
          if (paymentFilterDate && p.date !== paymentFilterDate) return false;
          return true;
        });

        const totalPaymentsPaid = filteredPayments.filter(p => p.paymentType === 'Payment').reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
        const totalReceiptsReceived = filteredPayments.filter(p => p.paymentType === 'Receipt').reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

        // Unified Cheque Register (from Purchase Bills + Payment Receipts)
        const todayObj = new Date();
        const todayYMD = todayObj.getFullYear() + '-' + String(todayObj.getMonth() + 1).padStart(2, '0') + '-' + String(todayObj.getDate()).padStart(2, '0');
        const allChequesList = [
          ...recentEntries
            .filter(entry => (parseFloat(entry.chequeAmount) || 0) > 0)
            .map(entry => ({
              source: "ખરીદી બિલ",
              refNo: `#${entry.voucherId}`,
              partyName: entry.farmerName || "",
              villageName: entry.villageName || "",
              mobileNumber: entry.mobileNumber || "",
              entryDate: normalizeToYMD(entry.date, entry.sheetName),
              chequeDate: normalizeToYMD(entry.chequeDate || entry.date, entry.sheetName),
              chequeNumber: entry.chequeNumber || "",
              bankName: entry.bankName || voucherSettings.bankName || "ICICI Bank",
              amount: parseFloat(entry.chequeAmount) || 0,
              subType: entry.sheetName === 'APMC' ? 'APMC' : 'Direct'
            })),
          ...paymentsList
            .filter(p => p.paymentMode === 'Cheque' && (parseFloat(p.amount) || 0) > 0)
            .map(p => ({
              source: p.paymentType === 'Receipt' ? "આવક પાવતી" : "ચુકવણી પાવતી",
              refNo: `#${p.receiptNo}`,
              partyName: p.partyName || "",
              villageName: p.villageName || "",
              mobileNumber: p.mobileNumber || "",
              entryDate: p.date || "",
              chequeDate: p.chequeDate || p.date || "",
              chequeNumber: p.chequeNumber || "",
              bankName: p.bankName || voucherSettings.bankName || "ICICI Bank",
              amount: parseFloat(p.amount) || 0,
              subType: p.paymentType === 'Receipt' ? 'આવક' : 'ચુકવણી'
            }))
        ];
        const futureChequesCount = allChequesList.filter(c => c.chequeDate && c.chequeDate > todayYMD).length;
        const filteredCheques = allChequesList
          .filter(c => {
            if (chequeFilterPreset === "future") return c.chequeDate && c.chequeDate > todayYMD;
            if (chequeFilterPreset === "today") return c.chequeDate === todayYMD;
            if (chequeFilterPreset === "range") {
              if (!c.chequeDate) return false;
              if (chequeStartDate && c.chequeDate < chequeStartDate) return false;
              if (chequeEndDate && c.chequeDate > chequeEndDate) return false;
              return true;
            }
            return true;
          })
          .sort((a, b) => {
            if (chequeFilterPreset === "future") return (a.chequeDate || '').localeCompare(b.chequeDate || '');
            return (b.chequeDate || '').localeCompare(a.chequeDate || '');
          });
        const totalFilteredChequesAmount = filteredCheques.reduce((s, c) => s + (c.amount || 0), 0);

        const handleExportChequesExcel = async () => {
          if (filteredCheques.length === 0) {
            alert("એક્સપોર્ટ કરવા માટે કોઈ ચેક નોંધાયેલો નથી.");
            return;
          }
          const XLSX = await import("xlsx");
          const rows = filteredCheques.map((c, idx) => ({
            "ક્રમ": idx + 1,
            "ચેક તારીખ": c.chequeDate ? c.chequeDate.split('-').reverse().join('/') : '',
            "ચેક નંબર": c.chequeNumber || '',
            "પાર્ટી / ખેડૂતનું નામ": c.partyName || '',
            "ગામ": c.villageName || '',
            "મોબાઈલ": c.mobileNumber || '',
            "સંદર્ભ (બિલ/પાવતી)": c.refNo || '',
            "પ્રકાર": c.subType || '',
            "બિલ તારીખ": c.entryDate ? c.entryDate.split('-').reverse().join('/') : '',
            "બેંક": c.bankName || '',
            "ચેક રકમ (₹)": Number(c.amount) || 0,
          }));
          rows.push({
            "ક્રમ": "",
            "ચેક તારીખ": "",
            "ચેક નંબર": "",
            "પાર્ટી / ખેડૂતનું નામ": `કુલ (${filteredCheques.length} ચેક)`,
            "ગામ": "",
            "મોબાઈલ": "",
            "સંદર્ભ (બિલ/પાવતી)": "",
            "પ્રકાર": "",
            "બિલ તારીખ": "",
            "બેંક": "કુલ રકમ",
            "ચેક રકમ (₹)": totalFilteredChequesAmount,
          });
          const ws = XLSX.utils.json_to_sheet(rows);
          ws['!cols'] = [
            { wch: 6 }, { wch: 13 }, { wch: 12 }, { wch: 26 }, { wch: 15 },
            { wch: 13 }, { wch: 16 }, { wch: 10 }, { wch: 13 }, { wch: 22 }, { wch: 14 }
          ];
          const wb = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(wb, ws, "Cheque Register");
          XLSX.writeFile(wb, `Cheque_Register_${todayYMD}.xlsx`);
        };

        const handlePrintCheques = () => {
          if (filteredCheques.length === 0) {
            alert("પ્રિન્ટ કરવા માટે કોઈ ચેક નોંધાયેલો નથી.");
            return;
          }
          const style = document.createElement('style');
          style.id = 'cheque-register-print-style';
          style.innerHTML = `
            @media print {
              @page { size: A4 portrait !important; margin: 8mm !important; }
              html, body, .app-container, .main-content {
                width: 100% !important; max-width: 100% !important; min-width: 100% !important;
                margin: 0 !important; padding: 0 !important; background: #ffffff !important;
                height: auto !important; overflow: visible !important;
              }
              body * { visibility: hidden !important; }
              #cheque-register-print-area, #cheque-register-print-area * { visibility: visible !important; }
              #cheque-register-print-area {
                position: absolute !important; left: 0 !important; top: 0 !important;
                width: 100% !important; max-width: 100% !important;
                background: #ffffff !important; box-shadow: none !important;
              }
              #cheque-register-print-area .chopdo-table th,
              #cheque-register-print-area .chopdo-table td {
                padding: 4px 6px !important; font-size: 11px !important; border: 1px solid #cbd5e1 !important;
              }
              .hide-on-print { display: none !important; }
            }
          `;
          document.head.appendChild(style);
          window.print();
          setTimeout(() => {
            const el = document.getElementById('cheque-register-print-style');
            if (el) el.remove();
          }, 1500);
        };

        return (
          <div className="animate-fade-in" style={{ padding: 0 }}>
            {/* TOP HEADER & SUB-TABS */}
            <div className="hide-on-print" style={{ marginBottom: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.8rem" }}>
                <div>
                  <h2 style={{ color: "var(--primary)", margin: 0, fontSize: "1.3rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <CreditCard size={22} /> પેમેન્ટ & પાવતી વ્યવસ્થાપન
                  </h2>
                  <p style={{ color: "var(--text-muted)", margin: "2px 0 0 0", fontSize: "0.82rem" }}>
                    ખેડૂત/પાર્ટી ચુકવણી, બાકી પેમેન્ટ અને આવક પાવતી રસીદ
                  </p>
                </div>

                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentSubTab("entry");
                      setPaymentForm({
                        ...initialPaymentForm,
                        bankName: voucherSettings.bankName || "ICICI Bank"
                      });
                    }}
                    className={`btn ${paymentSubTab === "entry" ? "btn-primary" : "btn-outline"}`}
                    style={{ display: "flex", alignItems: "center", gap: "0.4rem", padding: "0.45rem 0.85rem", fontSize: "0.88rem" }}
                  >
                    <PlusCircle size={16} /> નવી પાવતી
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPaymentSubTab("history");
                      fetchPayments();
                    }}
                    className={`btn ${paymentSubTab === "history" ? "btn-primary" : "btn-outline"}`}
                    style={{ display: "flex", alignItems: "center", gap: "0.4rem", padding: "0.45rem 0.85rem", fontSize: "0.88rem" }}
                  >
                    <FileText size={16} /> પાવતી રજિસ્ટર ({paymentsList.length})
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentSubTab("baki")}
                    className={`btn ${paymentSubTab === "baki" ? "btn-primary" : "btn-outline"}`}
                    style={{ display: "flex", alignItems: "center", gap: "0.4rem", padding: "0.45rem 0.85rem", fontSize: "0.88rem", borderColor: unpaidPurchases.length > 0 ? "var(--danger)" : "", color: unpaidPurchases.length > 0 && paymentSubTab !== "baki" ? "var(--danger)" : "" }}
                  >
                    <Clock size={16} /> બાકી ખેડૂતો ({unpaidPurchases.length})
                  </button>

                  <button
                    type="button"
                    onClick={() => { setPaymentSubTab("cheques"); fetchPayments(); }}
                    className={`btn ${paymentSubTab === "cheques" ? "btn-primary" : "btn-outline"}`}
                    style={{ display: "flex", alignItems: "center", gap: "0.4rem", padding: "0.45rem 0.85rem", fontSize: "0.88rem", borderColor: futureChequesCount > 0 ? "#0369a1" : "", color: futureChequesCount > 0 && paymentSubTab !== "cheques" ? "#0369a1" : "" }}
                  >
                    🏦 ચેક રજીસ્ટર ({futureChequesCount})
                  </button>
                </div>
              </div>
            </div>

            {/* SUBTAB 1: NEW PAYMENT / RECEIPT ENTRY FORM */}
            {paymentSubTab === "entry" && (
              <div className="glass-panel" style={{ padding: "1.5rem", borderRadius: "12px", maxWidth: "700px", margin: "0 auto", backgroundColor: "#fff" }}>
                <form onSubmit={handleSavePayment}>
                  {/* PAYMENT TYPE SELECTOR (PAYMENT vs RECEIPT) */}
                  <div style={{ marginBottom: "1.2rem" }}>
                    <label className="form-label" style={{ fontWeight: "700", marginBottom: "0.4rem" }}>વાઉચરનો પ્રકાર પસંદ કરો:</label>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                      <button
                        type="button"
                        onClick={() => setPaymentForm(prev => ({ ...prev, paymentType: "Payment" }))}
                        className="btn"
                        style={{
                          padding: "0.7rem",
                          fontWeight: "800",
                          fontSize: "0.95rem",
                          border: paymentForm.paymentType === "Payment" ? "2px solid #dc2626" : "1.5px solid #cbd5e1",
                          background: paymentForm.paymentType === "Payment" ? "#fef2f2" : "#ffffff",
                          color: paymentForm.paymentType === "Payment" ? "#b91c1c" : "#64748b",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "0.5rem"
                        }}
                      >
                        <ArrowUpRight size={18} /> 🔴 ચુકવણી / જાવક (Payment)
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentForm(prev => ({ ...prev, paymentType: "Receipt" }))}
                        className="btn"
                        style={{
                          padding: "0.7rem",
                          fontWeight: "800",
                          fontSize: "0.95rem",
                          border: paymentForm.paymentType === "Receipt" ? "2px solid #16a34a" : "1.5px solid #cbd5e1",
                          background: paymentForm.paymentType === "Receipt" ? "#f0fdf4" : "#ffffff",
                          color: paymentForm.paymentType === "Receipt" ? "#166534" : "#64748b",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "0.5rem"
                        }}
                      >
                        <ArrowDownLeft size={18} /> 🟢 આવક / જમા (Receipt)
                      </button>
                    </div>
                  </div>

                  {/* DATE & VOUCHER NO */}
                  <div className="grid-equal-2" style={{ marginBottom: "1rem" }}>
                    <div className="form-group">
                      <label className="form-label">તારીખ (Date) *</label>
                      <input
                        type="date"
                        className="form-input"
                        value={paymentForm.date}
                        onChange={(e) => setPaymentForm({ ...paymentForm, date: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">પાવતી / વાઉચર નં (ખાલી રાખતાં ઓટો આવશે)</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="દા.ત. PAY-001"
                        value={paymentForm.receiptNo}
                        onChange={(e) => setPaymentForm({ ...paymentForm, receiptNo: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* PARTY NAME */}
                  <div className="form-group" style={{ marginBottom: "1rem" }}>
                    <label className="form-label">શ્રી પાર્ટી / ખેડૂત / ખાતાનું નામ *</label>
                    <input
                      type="text"
                      list="farmer-suggestions"
                      className="form-input"
                      placeholder="નામ લખો અથવા નીચેથી પસંદ કરો"
                      value={paymentForm.partyName}
                      onChange={(e) => {
                        const name = e.target.value;
                        setPaymentForm(prev => ({
                          ...prev,
                          partyName: name
                        }));
                      }}
                      required
                    />
                    <datalist id="farmer-suggestions">
                      {uniqueFarmers.map((fn, i) => (
                        <option key={i} value={fn} />
                      ))}
                    </datalist>
                  </div>

                  {/* AMOUNT BOX */}
                  <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "10px", border: "1.5px solid #cbd5e1", marginBottom: "1.2rem" }}>
                    <label className="form-label" style={{ fontSize: "1rem", fontWeight: "800", color: paymentForm.paymentType === "Payment" ? "#b91c1c" : "#166534" }}>
                      {paymentForm.paymentType === "Payment" ? "ચૂકવવાની રકમ (Amount ₹) *" : "મળેલ રકમ (Amount ₹) *"}
                    </label>
                    <input
                      type="number"
                      step="1"
                      className="form-input"
                      style={{ fontSize: "1.4rem", fontWeight: "800", padding: "0.6rem 0.8rem", color: paymentForm.paymentType === "Payment" ? "#b91c1c" : "#166534" }}
                      placeholder="₹ 0"
                      value={paymentForm.amount}
                      onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                      required
                    />
                    {paymentForm.amount && !isNaN(Number(paymentForm.amount)) && (
                      <div style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "4px" }}>
                        અંકે રૂપિયા: <strong>{numberToWords(Number(paymentForm.amount))}</strong>
                      </div>
                    )}
                  </div>

                  {/* PAYMENT MODE SELECTOR */}
                  <div style={{ marginBottom: "1rem" }}>
                    <label className="form-label" style={{ fontWeight: "700" }}>ચુકવણીનું માધ્યમ (Payment Mode):</label>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.5rem" }}>
                      {["Cash", "Cheque", "Online"].map(mode => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setPaymentForm({ ...paymentForm, paymentMode: mode })}
                          className="btn"
                          style={{
                            padding: "0.55rem",
                            fontSize: "0.9rem",
                            fontWeight: "700",
                            border: paymentForm.paymentMode === mode ? "2px solid var(--primary)" : "1px solid #cbd5e1",
                            background: paymentForm.paymentMode === mode ? "rgba(46, 125, 50, 0.1)" : "#ffffff",
                            color: paymentForm.paymentMode === mode ? "var(--primary)" : "#64748b"
                          }}
                        >
                          {mode === "Cash" && "💵 રોકડ (Cash)"}
                          {mode === "Cheque" && "🏦 બેંક ચેક (Cheque)"}
                          {mode === "Online" && "📱 UPI / RTGS"}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* CHEQUE DETAILS (IF MODE IS CHEQUE) */}
                  {paymentForm.paymentMode === "Cheque" && (
                    <div style={{ background: "#eff6ff", padding: "0.9rem", borderRadius: "8px", border: "1px solid #bfdbfe", marginBottom: "1rem" }}>
                      <div className="grid-equal-2" style={{ marginBottom: "0.6rem" }}>
                        <div className="form-group">
                          <label className="form-label">ચેક નંબર *</label>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="દા.ત. 3487"
                            value={paymentForm.chequeNumber}
                            onChange={(e) => setPaymentForm({ ...paymentForm, chequeNumber: e.target.value })}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">ચેક તારીખ *</label>
                          <input
                            type="date"
                            className="form-input"
                            value={paymentForm.chequeDate || paymentForm.date}
                            onChange={(e) => setPaymentForm({ ...paymentForm, chequeDate: e.target.value })}
                            required
                          />
                        </div>
                      </div>
                      <div className="form-group">
                        <label className="form-label">બેંકનું નામ</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="બેંકનું નામ"
                          value={paymentForm.bankName}
                          onChange={(e) => setPaymentForm({ ...paymentForm, bankName: e.target.value })}
                        />
                      </div>
                    </div>
                  )}

                  {/* REMARKS */}
                  <div className="form-group" style={{ marginBottom: "1.2rem" }}>
                    <label className="form-label">વિગત / શેરો (Narration / Remark)</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="દા.ત. મગફળી ખરીદી બિલ પેટે ચૂકવણી / ગાડી ભાડું"
                      value={paymentForm.remarks}
                      onChange={(e) => setPaymentForm({ ...paymentForm, remarks: e.target.value })}
                    />
                  </div>

                  {paymentForm.referenceBillNo && (
                    <div style={{ marginBottom: "1.2rem", display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.9rem", color: "#1e293b" }}>
                      <input
                        type="checkbox"
                        id="updatePurchasePendingCheck"
                        checked={paymentForm.updatePurchasePending}
                        onChange={(e) => setPaymentForm({ ...paymentForm, updatePurchasePending: e.target.checked })}
                        style={{ width: "18px", height: "18px", cursor: "pointer" }}
                      />
                      <label htmlFor="updatePurchasePendingCheck" style={{ cursor: "pointer", fontWeight: "600" }}>
                        આ રકમ ખરીદી બિલ #{paymentForm.referenceBillNo} ના બાકી હિસાબમાં આપોઆપ જમા કરવી
                      </label>
                    </div>
                  )}

                  {/* ACTION BUTTONS */}
                  <div style={{ display: "flex", gap: "0.75rem" }}>
                    <button
                      type="submit"
                      disabled={isSavingPayment}
                      className="btn btn-primary"
                      style={{ flex: 1, padding: "0.75rem", fontSize: "1rem", fontWeight: "800", display: "flex", justifyContent: "center", alignItems: "center", gap: "0.5rem" }}
                    >
                      <Save size={18} /> {isSavingPayment ? "સેવ થઈ રહ્યું છે..." : "💾 સેવ કરો અને પાવતી બનાવો"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentForm({ ...initialPaymentForm, bankName: voucherSettings.bankName || "ICICI Bank" })}
                      className="btn btn-outline"
                      style={{ padding: "0.75rem 1.2rem" }}
                    >
                      રિસેટ
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* SUBTAB 2: PAYMENT REGISTER / HISTORY */}
            {paymentSubTab === "history" && (
              <div>
                {/* FILTER BAR */}
                <div className="glass-panel" style={{ padding: "0.75rem 1rem", borderRadius: "10px", marginBottom: "1rem", display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
                    <select
                      value={paymentFilterType}
                      onChange={(e) => setPaymentFilterType(e.target.value)}
                      className="form-input"
                      style={{ padding: "0.4rem 0.6rem", fontSize: "0.85rem", width: "auto" }}
                    >
                      <option value="all">તમામ પ્રકાર (ચુકવણી + આવક)</option>
                      <option value="Payment">🔴 ફક્ત ચુકવણી (Payment Out)</option>
                      <option value="Receipt">🟢 ફક્ત આવક (Receipt In)</option>
                    </select>

                    <input
                      type="date"
                      className="form-input filter-date"
                      value={paymentFilterDate}
                      onChange={(e) => setPaymentFilterDate(e.target.value)}
                      style={{ padding: "0.4rem 0.6rem", fontSize: "0.85rem", width: "auto" }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const today = new Date().toISOString().split("T")[0];
                        setPaymentFilterDate(today);
                      }}
                      className="btn btn-outline"
                      style={{ padding: "0.4rem 0.6rem", fontSize: "0.8rem" }}
                    >
                      આજે
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentFilterDate("")}
                      className="btn btn-outline"
                      style={{ padding: "0.4rem 0.6rem", fontSize: "0.8rem" }}
                    >
                      બધા દિવસો
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={fetchPayments}
                    className="btn btn-outline"
                    style={{ padding: "0.4rem 0.75rem", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "0.3rem" }}
                  >
                    <RefreshCw size={14} /> રિફ્રેશ
                  </button>
                </div>

                {/* SUMMARY STATS BAR */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.75rem", marginBottom: "1rem" }}>
                  <div style={{ background: "#fef2f2", padding: "0.8rem 1rem", borderRadius: "10px", border: "1px solid #fecaca" }}>
                    <div style={{ fontSize: "0.8rem", color: "#991b1b", fontWeight: "700" }}>કુલ ચુકવણી (Payment Out)</div>
                    <div style={{ fontSize: "1.3rem", fontWeight: "800", color: "#dc2626" }}>₹{totalPaymentsPaid.toLocaleString('en-IN')}</div>
                  </div>
                  <div style={{ background: "#f0fdf4", padding: "0.8rem 1rem", borderRadius: "10px", border: "1px solid #bbf7d0" }}>
                    <div style={{ fontSize: "0.8rem", color: "#166534", fontWeight: "700" }}>કુલ આવક (Receipt In)</div>
                    <div style={{ fontSize: "1.3rem", fontWeight: "800", color: "#16a34a" }}>₹{totalReceiptsReceived.toLocaleString('en-IN')}</div>
                  </div>
                  <div style={{ background: "#eff6ff", padding: "0.8rem 1rem", borderRadius: "10px", border: "1px solid #bfdbfe" }}>
                    <div style={{ fontSize: "0.8rem", color: "#1e40af", fontWeight: "700" }}>કુલ પાવતીઓ</div>
                    <div style={{ fontSize: "1.3rem", fontWeight: "800", color: "#2563eb" }}>{filteredPayments.length} એન્ટ્રી</div>
                  </div>
                </div>

                {/* TABLE OF PAYMENTS */}
                {isLoadingPayments ? (
                  <p style={{ textAlign: "center", padding: "2rem" }}>લોડ થઈ રહ્યું છે...</p>
                ) : filteredPayments.length === 0 ? (
                  <div className="glass-panel" style={{ padding: "2.5rem", textAlign: "center", color: "var(--text-muted)", borderRadius: "10px" }}>
                    કોઈ પાવતી કે ચુકવણી એન્ટ્રી મળી નથી.
                  </div>
                ) : (
                  <div className="table-responsive" style={{ overflowX: "auto" }}>
                    <table className="chopdo-table" style={{ background: "#fff", borderRadius: "10px", overflow: "hidden", boxShadow: "0 2px 10px rgba(0,0,0,0.05)" }}>
                      <thead>
                        <tr>
                          <th>તારીખ</th>
                          <th>વાઉચર નં</th>
                          <th>પ્રકાર</th>
                          <th>પાર્ટીનું નામ</th>
                          <th>રકમ (₹)</th>
                          <th>માધ્યમ</th>
                          <th>વિગત / સંદર્ભ</th>
                          <th style={{ textAlign: "right" }}>એક્શન</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPayments.map((p, idx) => {
                          const isPay = p.paymentType === 'Payment';
                          return (
                            <tr key={idx}>
                              <td>{p.date ? p.date.split('-').reverse().join('/') : ''}</td>
                              <td style={{ fontWeight: "700" }}>#{p.receiptNo}</td>
                              <td>
                                <span style={{ padding: "2px 6px", borderRadius: "4px", fontSize: "0.75rem", fontWeight: "800", background: isPay ? "#fee2e2" : "#dcfce7", color: isPay ? "#dc2626" : "#166534" }}>
                                  {isPay ? "ચુકવણી" : "આવક"}
                                </span>
                              </td>
                              <td style={{ fontWeight: "700" }}>
                                {p.partyName}
                                {p.villageName && <span style={{ fontWeight: "normal", fontSize: "0.78rem", color: "var(--text-muted)" }}> ({p.villageName})</span>}
                              </td>
                              <td style={{ fontWeight: "800", color: isPay ? "#dc2626" : "#166534" }}>
                                ₹{Number(p.amount).toLocaleString('en-IN')}
                              </td>
                              <td>
                                <div>{p.paymentMode}</div>
                                {p.paymentMode === 'Cheque' && p.chequeNumber && (
                                  <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>#{p.chequeNumber}</div>
                                )}
                              </td>
                              <td style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                                {p.remarks}
                                {p.referenceBillNo && <span style={{ marginLeft: "4px", fontWeight: "700", color: "var(--primary)" }}>[બિલ #{p.referenceBillNo}]</span>}
                              </td>
                              <td style={{ textAlign: "right" }}>
                                <div style={{ display: "flex", gap: "4px", justifyContent: "flex-end" }}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedPaymentReceipt(p);
                                      setShowPaymentReceiptModal(true);
                                    }}
                                    className="btn btn-outline"
                                    style={{ padding: "2px 6px", fontSize: "0.75rem" }}
                                    title="પહોંચ પ્રિન્ટ"
                                  >
                                    <Printer size={13} /> પહોંચ
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSharePaymentWhatsApp(p)}
                                    className="btn btn-outline"
                                    style={{ padding: "2px 6px", fontSize: "0.75rem", borderColor: "#25D366", color: "#25D366" }}
                                    title="WhatsApp શેર"
                                  >
                                    <Share2 size={13} />
                                  </button>
                                  {role === "admin" && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeletePayment(p.id)}
                                      className="btn btn-outline"
                                      style={{ padding: "2px 6px", fontSize: "0.75rem", borderColor: "#ef4444", color: "#ef4444" }}
                                      title="ડીલીટ"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* SUBTAB 3: QUICK PAY FROM PENDING PURCHASE BILLS */}
            {paymentSubTab === "baki" && (
              <div>
                <div style={{ marginBottom: "1rem", padding: "0.75rem 1rem", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "10px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                  <div>
                    <strong style={{ color: "#b91c1c" }}>⚠️ બાકી પેમેન્ટ ચૂકવવાની યાદી</strong>
                    <div style={{ fontSize: "0.82rem", color: "#7f1d1d" }}>ખરીદીના જે બિલોમાં નાણાં ચૂકવવાના બાકી છે તેમની યાદી. અહીંથી ૧-ક્લિકમાં ચુકવણી કરો.</div>
                  </div>
                  <div style={{ fontSize: "1.1rem", fontWeight: "800", color: "#b91c1c" }}>
                    કુલ બાકી: ₹{unpaidPurchases.reduce((s, e) => s + (parseFloat(e.finalAmount) - (parseFloat(e.cashAmount) || 0) - (parseFloat(e.chequeAmount) || 0)), 0).toLocaleString('en-IN')}
                  </div>
                </div>

                {unpaidPurchases.length === 0 ? (
                  <div className="glass-panel" style={{ padding: "2.5rem", textAlign: "center", color: "#166534", background: "#f0fdf4", borderRadius: "10px" }}>
                    ✅ તમામ ખેડૂતોનું પેમેન્ટ પૂર્ણ છે! કોઈ બાકી પેમેન્ટ નથી.
                  </div>
                ) : (
                  <div className="table-responsive" style={{ overflowX: "auto" }}>
                    <table className="chopdo-table" style={{ background: "#fff", borderRadius: "10px", overflow: "hidden", boxShadow: "0 2px 10px rgba(0,0,0,0.05)" }}>
                      <thead>
                        <tr>
                          <th>બિલ નં</th>
                          <th>તારીખ</th>
                          <th>પ્રકાર</th>
                          <th>ખેડૂતનું નામ</th>
                          <th>ગામ</th>
                          <th>કુલ બિલ (₹)</th>
                          <th>ચૂકવેલ (₹)</th>
                          <th>બાકી રકમ (₹)</th>
                          <th style={{ textAlign: "right" }}>ચુકવણી</th>
                        </tr>
                      </thead>
                      <tbody>
                        {unpaidPurchases.map((entry, idx) => {
                          const finalAmt = parseFloat(entry.finalAmount) || 0;
                          const paidAmt = (parseFloat(entry.cashAmount) || 0) + (parseFloat(entry.chequeAmount) || 0);
                          const bakiAmt = Math.max(0, finalAmt - paidAmt);
                          const dmy = entry.date ? entry.date.split('-').reverse().join('/') : '';

                          return (
                            <tr key={idx} style={{ background: "#fff5f5" }}>
                              <td style={{ fontWeight: "700" }}>#{entry.voucherId}</td>
                              <td>{dmy}</td>
                              <td>
                                <span style={{ fontSize: "0.75rem", padding: "2px 6px", borderRadius: "4px", background: entry.sheetName === 'APMC' ? '#e0f2fe' : '#fef3c7', color: entry.sheetName === 'APMC' ? '#0369a1' : '#b45309', fontWeight: "bold" }}>
                                  {entry.sheetName === 'APMC' ? 'APMC' : 'Direct'}
                                </span>
                              </td>
                              <td style={{ fontWeight: "800", color: "#1e293b" }}>{entry.farmerName}</td>
                              <td>{entry.villageName || '—'}</td>
                              <td style={{ fontWeight: "700" }}>₹{finalAmt.toLocaleString('en-IN')}</td>
                              <td style={{ color: "#166534" }}>₹{paidAmt.toLocaleString('en-IN')}</td>
                              <td style={{ fontWeight: "800", color: "#dc2626", fontSize: "0.95rem" }}>
                                ₹{bakiAmt.toLocaleString('en-IN')}
                              </td>
                              <td style={{ textAlign: "right" }}>
                                <button
                                  type="button"
                                  onClick={() => handleQuickPayBaki({
                                    voucherId: entry.voucherId,
                                    farmerName: entry.farmerName,
                                    villageName: entry.villageName,
                                    mobileNumber: entry.mobileNumber,
                                    amount: bakiAmt
                                  })}
                                  className="btn btn-primary"
                                  style={{ padding: "0.35rem 0.75rem", fontSize: "0.82rem", fontWeight: "700" }}
                                >
                                  💳 ચૂકવો
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* SUBTAB 4: CHEQUE REGISTER (PDC / FUTURE & ALL CHEQUES BY CHEQUE DATE) */}
            {paymentSubTab === "cheques" && (
              <div>
                <div className="glass-panel hide-on-print" style={{ padding: "0.75rem 1rem", borderRadius: "10px", marginBottom: "1rem", display: "flex", flexWrap: "wrap", gap: "0.6rem", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", gap: "0.45rem", alignItems: "center", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => { setChequeFilterPreset("future"); setChequeStartDate(""); setChequeEndDate(""); }}
                      className={`btn ${chequeFilterPreset === "future" ? "btn-primary" : "btn-outline"}`}
                      style={{ padding: "0.4rem 0.7rem", fontSize: "0.84rem" }}
                    >
                      📅 આગળના ચેક ({futureChequesCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => { setChequeFilterPreset("today"); setChequeStartDate(""); setChequeEndDate(""); }}
                      className={`btn ${chequeFilterPreset === "today" ? "btn-primary" : "btn-outline"}`}
                      style={{ padding: "0.4rem 0.7rem", fontSize: "0.84rem" }}
                    >
                      આજના ચેક
                    </button>
                    <button
                      type="button"
                      onClick={() => { setChequeFilterPreset("all"); setChequeStartDate(""); setChequeEndDate(""); }}
                      className={`btn ${chequeFilterPreset === "all" ? "btn-primary" : "btn-outline"}`}
                      style={{ padding: "0.4rem 0.7rem", fontSize: "0.84rem" }}
                    >
                      બધા ચેક ({allChequesList.length})
                    </button>
                  </div>

                  <div style={{ display: "flex", gap: "0.4rem", alignItems: "center", flexWrap: "wrap" }}>
                    <span style={{ fontSize: "0.82rem", fontWeight: "700", color: "var(--text-muted)" }}>ચેક તારીખ:</span>
                    <input
                      type="date"
                      className="form-input filter-date"
                      value={chequeStartDate}
                      onChange={(e) => { setChequeStartDate(e.target.value); setChequeFilterPreset("range"); }}
                      style={{ padding: "0.35rem 0.5rem", fontSize: "0.84rem", width: "auto" }}
                    />
                    <span style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>થી</span>
                    <input
                      type="date"
                      className="form-input filter-date"
                      value={chequeEndDate}
                      onChange={(e) => { setChequeEndDate(e.target.value); setChequeFilterPreset("range"); }}
                      style={{ padding: "0.35rem 0.5rem", fontSize: "0.84rem", width: "auto" }}
                    />
                    <button
                      type="button"
                      onClick={handleExportChequesExcel}
                      className="btn btn-outline"
                      style={{ padding: "0.38rem 0.7rem", fontSize: "0.84rem", borderColor: "#059669", color: "#059669", display: "flex", alignItems: "center", gap: "0.35rem" }}
                      title="Excel (XLSX) ડાઉનલોડ કરો"
                    >
                      <Download size={14} /> Excel (XLS)
                    </button>
                    <button
                      type="button"
                      onClick={handlePrintCheques}
                      className="btn btn-primary"
                      style={{ padding: "0.38rem 0.7rem", fontSize: "0.84rem", display: "flex", alignItems: "center", gap: "0.35rem" }}
                      title="ચેક રજીસ્ટર પ્રિન્ટ કરો"
                    >
                      <Printer size={14} /> પ્રિન્ટ
                    </button>
                  </div>
                </div>

                <div id="cheque-register-print-area">
                  <div style={{ marginBottom: "1rem", padding: "0.75rem 1rem", background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "10px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                    <div>
                      <div style={{ fontSize: "0.78rem", fontWeight: "700", color: "#475569", marginBottom: "2px" }}>
                        {voucherSettings.firmName || "દર્શન સીડ્સ ઇન્ડસ્ટ્રીઝ"}
                      </div>
                      <strong style={{ color: "#1d4ed8" }}>
                        🏦 {chequeFilterPreset === "future" ? "આગળની તારીખના ચેક (PDC)" : chequeFilterPreset === "today" ? "આજની તારીખના ચેક" : chequeFilterPreset === "range" ? `તારીખ રેન્જના ચેક (${chequeStartDate ? chequeStartDate.split('-').reverse().join('/') : '...'} થી ${chequeEndDate ? chequeEndDate.split('-').reverse().join('/') : '...'})` : "તમામ ચેક રજીસ્ટર"}
                      </strong>
                      <div style={{ fontSize: "0.82rem", color: "#1e40af" }}>કુલ ચેક: {filteredCheques.length}</div>
                    </div>
                    <div style={{ fontSize: "1.1rem", fontWeight: "800", color: "#1d4ed8" }}>
                      કુલ ચેક રકમ: ₹{totalFilteredChequesAmount.toLocaleString('en-IN')}
                    </div>
                  </div>

                  {filteredCheques.length === 0 ? (
                    <div className="glass-panel" style={{ padding: "2.5rem", textAlign: "center", color: "var(--text-muted)", borderRadius: "10px" }}>
                      આ ફિલ્ટરમાં કોઈ ચેક નોંધાયેલો નથી.
                    </div>
                  ) : (
                    <div className="table-responsive" style={{ overflowX: "auto" }}>
                      <table className="chopdo-table" style={{ background: "#fff", borderRadius: "10px", overflow: "hidden", boxShadow: "0 2px 10px rgba(0,0,0,0.05)" }}>
                        <thead>
                          <tr>
                            <th>ચેક તારીખ</th>
                            <th>ચેક નંબર</th>
                            <th>પાર્ટી / ખેડૂત</th>
                            <th>સંદર્ભ (બિલ/પાવતી)</th>
                            <th>બિલ તારીખ</th>
                            <th>બેંક</th>
                            <th style={{ textAlign: "right" }}>ચેક રકમ (₹)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredCheques.map((c, idx) => {
                            const chqDmy = c.chequeDate ? c.chequeDate.split('-').reverse().join('/') : '—';
                            const entDmy = c.entryDate ? c.entryDate.split('-').reverse().join('/') : '—';
                            const isFuture = c.chequeDate && c.chequeDate > todayYMD;
                            const isToday = c.chequeDate === todayYMD;
                            return (
                              <tr key={idx} style={{ background: isToday ? "#fefce8" : isFuture ? "#f0f9ff" : "#fff" }}>
                                <td style={{ fontWeight: "800", color: isToday ? "#b45309" : isFuture ? "#0369a1" : "#334155", whiteSpace: "nowrap" }}>
                                  {chqDmy}
                                  {isToday && <span style={{ marginLeft: "6px", fontSize: "0.7rem", background: "#fef08a", color: "#854d0e", padding: "1px 5px", borderRadius: "4px" }}>આજે</span>}
                                  {isFuture && <span style={{ marginLeft: "6px", fontSize: "0.7rem", background: "#bae6fd", color: "#075985", padding: "1px 5px", borderRadius: "4px" }}>PDC</span>}
                                </td>
                                <td style={{ fontWeight: "700", fontFamily: "monospace", fontSize: "0.92rem" }}>#{c.chequeNumber || '—'}</td>
                                <td>
                                  <div style={{ fontWeight: "800", color: "#1e293b" }}>{c.partyName}</div>
                                  <div style={{ fontSize: "0.78rem", color: "#64748b" }}>
                                    {c.villageName ? c.villageName : ''}{c.villageName && c.mobileNumber ? ' • ' : ''}{c.mobileNumber || ''}
                                  </div>
                                </td>
                                <td>
                                  <span style={{ fontWeight: "700" }}>{c.refNo}</span>
                                  <span style={{ marginLeft: "6px", fontSize: "0.72rem", padding: "2px 6px", borderRadius: "4px", background: "#f1f5f9", color: "#475569", fontWeight: "600" }}>{c.subType}</span>
                                </td>
                                <td style={{ fontSize: "0.85rem", color: "#475569", whiteSpace: "nowrap" }}>{entDmy}</td>
                                <td style={{ fontSize: "0.85rem", color: "#475569" }}>{c.bankName}</td>
                                <td style={{ textAlign: "right", fontWeight: "800", color: "#0f172a", fontSize: "0.95rem" }}>
                                  ₹{c.amount.toLocaleString('en-IN')}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                        <tfoot>
                          <tr style={{ background: "#f1f5f9", fontWeight: "800" }}>
                            <td colSpan={6} style={{ textAlign: "right" }}>કુલ ({filteredCheques.length} ચેક):</td>
                            <td style={{ textAlign: "right", color: "#1d4ed8", fontSize: "1rem" }}>₹{totalFilteredChequesAmount.toLocaleString('en-IN')}</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* ADMIN: SETTINGS */}
      {role === "admin" && activeTab === "settings" && (
        <div className="glass-panel animate-fade-in hide-on-print" style={{ padding: "1.5rem" }}>
          <h2 style={{ marginBottom: "1.5rem", fontSize: "1.2rem", color: "var(--primary)" }}>વાઉચર સિરીઝ સેટિંગ્સ</h2>
          <form onSubmit={async (e) => {
            e.preventDefault();
            const newSettings = { 
              apmcStart: parseInt(voucherSettings.apmcStart, 10), 
              apmcEnd: parseInt(voucherSettings.apmcEnd, 10), 
              apmcCurrent: parseInt(voucherSettings.apmcStart, 10), 
              directStart: parseInt(voucherSettings.directStart, 10), 
              directEnd: parseInt(voucherSettings.directEnd, 10), 
              directCurrent: parseInt(voucherSettings.directStart, 10), 
              bankName: voucherSettings.bankName,
              firmName: voucherSettings.firmName,
              ricohA4DriverA5Mode: !!voucherSettings.ricohA4DriverA5Mode,
              managerUsername: voucherSettings.managerUsername,
              managerPassword: voucherSettings.managerPassword
            };
            setVoucherSettings(newSettings);
            localStorage.setItem("voucherSettings", JSON.stringify(newSettings));
            localStorage.setItem("chequeSettings", JSON.stringify(chequeSettings));
            
            // Cloud sync to Neon DB
            fetch('/api/settings', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ voucherSettings: newSettings, chequeSettings })
            }).catch(err => console.error('Cloud settings save error', err));
            
            if (voucherSettings.managerUsername && voucherSettings.managerPassword) {
              try {
                await fetch('/api/auth/update', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ 
                    managerUser: voucherSettings.managerUsername, 
                    managerPass: voucherSettings.managerPassword,
                    apmcStart: newSettings.apmcStart,
                    apmcEnd: newSettings.apmcEnd,
                    directStart: newSettings.directStart,
                    directEnd: newSettings.directEnd,
                    bankName: newSettings.bankName,
                    firmName: newSettings.firmName
                  })
                });
              } catch (err) {
                console.error('Error saving manager credentials', err);
              }
            }
            
            alert("સેટિંગ્સ સેવ થઈ ગયા છે!");
          }}>
            <h3 style={{fontSize: "1rem", marginBottom: "0.5rem"}}>APMC (હરાજી) વાઉચર</h3>
            <div className="grid-responsive-2" style={{ marginBottom: "1rem" }}>
              <div className="form-group"><label className="form-label">શરૂઆત</label><input type="number" className="form-input" value={voucherSettings.apmcStart || ""} onChange={(e) => setVoucherSettings({...voucherSettings, apmcStart: e.target.value})} required /></div>
              <div className="form-group"><label className="form-label">અંત</label><input type="number" className="form-input" value={voucherSettings.apmcEnd || ""} onChange={(e) => setVoucherSettings({...voucherSettings, apmcEnd: e.target.value})} required /></div>
            </div>

            <h3 style={{fontSize: "1rem", marginBottom: "0.5rem"}}>Direct (ડાયરેક્ટ) વાઉચર</h3>
            <div className="grid-responsive-2">
              <div className="form-group"><label className="form-label">શરૂઆત</label><input type="number" className="form-input" value={voucherSettings.directStart || ""} onChange={(e) => setVoucherSettings({...voucherSettings, directStart: e.target.value})} required /></div>
              <div className="form-group"><label className="form-label">અંત</label><input type="number" className="form-input" value={voucherSettings.directEnd || ""} onChange={(e) => setVoucherSettings({...voucherSettings, directEnd: e.target.value})} required /></div>
            </div>

            <div className="form-group" style={{ marginTop: "1rem" }}>
              <label className="form-label">ડિફૉલ્ટ બેંકનું નામ (Default Bank)</label>
              <input type="text" className="form-input" value={voucherSettings.bankName || ""} onChange={(e) => setVoucherSettings({...voucherSettings, bankName: e.target.value})} placeholder="દા.ત. SBI" />
            </div>
            <div className="form-group" style={{ marginTop: "1rem" }}>
              <label className="form-label">પ્રિન્ટ માટે પેઢીનું નામ (Firm Name)</label>
              <input type="text" className="form-input" value={voucherSettings.firmName || ""} onChange={(e) => setVoucherSettings({...voucherSettings, firmName: e.target.value})} placeholder="દા.ત. DARSHAN SEEDS INDUSTRIES" />
            </div>

            <div className="form-group" style={{ marginTop: "1rem", padding: "0.75rem", background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "8px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "0.6rem", cursor: "pointer", fontWeight: "700", color: "#1e3a8a", fontSize: "0.9rem" }}>
                <input
                  type="checkbox"
                  checked={!!voucherSettings.ricohA4DriverA5Mode}
                  onChange={(e) => setVoucherSettings({...voucherSettings, ricohA4DriverA5Mode: e.target.checked})}
                  style={{ width: "18px", height: "18px" }}
                />
                RICOH A4-ડ્રાઈવરમાં A5 કાગળ મોડ (જો પ્રિન્ટ બંને બાજુથી કપાતી હોય તો ચાલુ કરો)
              </label>
              <div style={{ fontSize: "0.78rem", color: "#1e40af", marginTop: "4px", paddingLeft: "26px" }}>
                જ્યારે પ્રિન્ટર ડ્રાઈવર A4 પર સેટ હોય અને ટ્રેમાં વચ્ચે A5 કાગળ મૂકેલો હોય ત્યારે બિલને બરાબર વચ્ચે (132mm માં) ફિટ કરીને પ્રિન્ટ કરશે.
              </div>
            </div>

            <h3 style={{fontSize: "1rem", marginTop: "1.5rem", marginBottom: "0.5rem"}}>મેનેજર લોગીન સેટિંગ્સ</h3>
            <div className="grid-responsive-2">
              <div className="form-group"><label className="form-label">યુઝરનેમ</label><input type="text" className="form-input" value={voucherSettings.managerUsername || ""} onChange={(e) => setVoucherSettings({...voucherSettings, managerUsername: e.target.value})} placeholder="દા.ત. admin" /></div>
              <div className="form-group"><label className="form-label">પાસવર્ડ</label><input type="text" className="form-input" value={voucherSettings.managerPassword || ""} onChange={(e) => setVoucherSettings({...voucherSettings, managerPassword: e.target.value})} placeholder="નવો પાસવર્ડ" /></div>
            </div>

            <h3 style={{fontSize: "1rem", marginTop: "1.5rem", marginBottom: "0.5rem"}}>ચેક પ્રિન્ટિંગ સેટિંગ્સ (cm માં)</h3>
            <div className="grid-responsive-3">
              <div className="form-group"><label className="form-label">તારીખ Top</label><input type="text" className="form-input" value={chequeSettings.dateTop} onChange={(e) => setChequeSettings({...chequeSettings, dateTop: e.target.value})} /></div>
              <div className="form-group"><label className="form-label">તારીખ Left</label><input type="text" className="form-input" value={chequeSettings.dateLeft} onChange={(e) => setChequeSettings({...chequeSettings, dateLeft: e.target.value})} /></div>
              <div className="form-group"><label className="form-label">તારીખ અક્ષરો વચ્ચે જગ્યા(px)</label><input type="text" className="form-input" value={chequeSettings.dateCharSpacing} onChange={(e) => setChequeSettings({...chequeSettings, dateCharSpacing: e.target.value})} /></div>
              
              <div className="form-group"><label className="form-label">નામ Top</label><input type="text" className="form-input" value={chequeSettings.payeeTop} onChange={(e) => setChequeSettings({...chequeSettings, payeeTop: e.target.value})} /></div>
              <div className="form-group"><label className="form-label">નામ Left</label><input type="text" className="form-input" value={chequeSettings.payeeLeft} onChange={(e) => setChequeSettings({...chequeSettings, payeeLeft: e.target.value})} /></div>
              <div className="form-group"></div>

              <div className="form-group"><label className="form-label">રકમ(શબ્દો) Top</label><input type="text" className="form-input" value={chequeSettings.amountWordsTop} onChange={(e) => setChequeSettings({...chequeSettings, amountWordsTop: e.target.value})} /></div>
              <div className="form-group"><label className="form-label">રકમ(શબ્દો) Left</label><input type="text" className="form-input" value={chequeSettings.amountWordsLeft} onChange={(e) => setChequeSettings({...chequeSettings, amountWordsLeft: e.target.value})} /></div>
              <div className="form-group"><label className="form-label">રકમ(શબ્દો) પહોળાઈ</label><input type="text" className="form-input" value={chequeSettings.amountWordsWidth} onChange={(e) => setChequeSettings({...chequeSettings, amountWordsWidth: e.target.value})} /></div>
              
              <div className="form-group"><label className="form-label">રકમ(આંકડા) Top</label><input type="text" className="form-input" value={chequeSettings.amountNumTop} onChange={(e) => setChequeSettings({...chequeSettings, amountNumTop: e.target.value})} /></div>
              <div className="form-group"><label className="form-label">રકમ(આંકડા) Left</label><input type="text" className="form-input" value={chequeSettings.amountNumLeft} onChange={(e) => setChequeSettings({...chequeSettings, amountNumLeft: e.target.value})} /></div>
            </div>

            <button type="submit" className="btn btn-success" style={{ width: "100%", marginTop: "1.5rem" }}>સેટિંગ્સ સેવ કરો</button>
          </form>

          {/* CLOUD DATABASE & MIGRATION */}
          <div style={{ marginTop: "2rem", padding: "1.2rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid #cbd5e1" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                  <strong style={{ fontSize: "1rem", color: "#1e293b" }}>ડેટાબેઝ સિસ્ટમ:</strong>
                  <span style={{ 
                    fontSize: "0.85rem", 
                    padding: "3px 10px", 
                    borderRadius: "6px", 
                    backgroundColor: dbSource === 'neon' ? '#dcfce7' : '#fef9c3', 
                    color: dbSource === 'neon' ? '#166534' : '#854d0e',
                    fontWeight: "600",
                    border: dbSource === 'neon' ? '1px solid #86efac' : '1px solid #fde047'
                  }}>
                    {dbSource === 'neon' ? '⚡ Neon Postgres (હાઈ-સ્પીડ ક્લાઉડ DB)' : '📊 Google Sheets (ડિફોલ્ટ મોડ)'}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748b", maxWidth: "600px" }}>
                  {dbSource === 'neon' 
                    ? 'તમારો બધો ડેટા અને સેટિંગ્સ Neon Cloud Database માં હાઈ-સ્પીડથી સુરક્ષિત છે.' 
                    : 'જ્યારે Neon DATABASE_URL સેટ થશે ત્યારે ડેટાબેઝ આપોઆપ Neon પર સ્વિચ થઈ જશે. નીચેના બટનથી ગૂગલ શીટનો તમામ જૂનો ડેટા Neon માં લાવી શકાય છે.'}
                </p>
              </div>

              <button 
                type="button" 
                onClick={async () => {
                  if (!confirm("શું તમે Google Sheets નો તમામ જૂનો ડેટા Neon Postgres માં Import કરવા માંગો છો?")) return;
                  setIsMigrating(true);
                  try {
                    const res = await fetch('/api/migrate', { method: 'POST' });
                    let data;
                    try {
                      data = await res.json();
                    } catch (e) {
                      throw new Error(res.statusText || "સર્વર પ્રતિસાદ મળ્યો નથી");
                    }
                    if (data && data.success) {
                      alert(data.message);
                      setDbSource('neon');
                      fetchRecentEntries();
                    } else {
                      alert("માઈગ્રેશન એરર: " + (data?.error || "કંઈક ખોટું થયું"));
                    }
                  } catch (err) {
                    alert("કનેક્શન એરર: " + err.message);
                  } finally {
                    setIsMigrating(false);
                  }
                }} 
                disabled={isMigrating} 
                className="btn btn-primary"
                style={{ padding: "0.6rem 1.2rem", fontSize: "0.9rem" }}
              >
                {isMigrating ? "માઈગ્રેશન ચાલુ છે..." : "🔄 Google Sheets નો જૂનો ડેટા Neon માં લાવો"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showViewModal && selectedEntry && (
        <div className="modal-overlay">
          <div className="glass-panel animate-fade-in hide-on-print" style={{ padding: "2rem", maxWidth: "500px", width: "95%", backgroundColor: "#fff" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1.5rem" }}>
              <h2 style={{ color: "var(--primary)", margin: 0 }}>એન્ટ્રી વિગત</h2>
              <button onClick={() => setShowViewModal(false)} className="btn btn-outline" style={{ padding: "0.5rem" }}><X size={18} /></button>
            </div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem", fontSize: "1.1rem", color: "#333" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>વાઉચર નં:</span><strong>{selectedEntry.voucherId}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>તારીખ:</span><strong>{selectedEntry.date}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>ખેડૂતનું નામ:</span><strong>{selectedEntry.farmerName}{selectedEntry.villageName ? ` - ${selectedEntry.villageName}` : ''}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>નેટ વજન:</span><strong>{selectedEntry.netWeight} kg</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>ફાઇનલ વજન:</span><strong>{Math.floor(Number(selectedEntry.finalWeight))} kg</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>રકમ:</span><strong style={{ color: "var(--success)" }}>₹ {selectedEntry.finalAmount}</strong></div>
              {parseFloat(selectedEntry.chequeAmount) > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.95rem" }}>
                  <span>ચેક વિગત:</span>
                  <strong>
                    ₹{selectedEntry.chequeAmount} {selectedEntry.chequeNumber ? `(#${selectedEntry.chequeNumber})` : ''} {selectedEntry.chequeDate ? `[તા: ${selectedEntry.chequeDate.split('-').reverse().join('/')}]` : ''}
                  </strong>
                </div>
              )}
              {parseFloat(selectedEntry.cashAmount) > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.95rem" }}>
                  <span>રોકડ:</span>
                  <strong>₹{selectedEntry.cashAmount}</strong>
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>સ્ટેટસ:</span><strong>{selectedEntry.status}</strong></div>
            </div>

            <div style={{ display: "flex", gap: "1rem", marginTop: "2rem" }}>
              <button onClick={() => handlePrintFromView('invoice')} className="btn btn-primary" style={{ flex: 1, padding: "0.8rem" }}><Printer size={18} /> પહોંચ</button>
              <button onClick={() => handlePrintFromView('cheque')} className="btn btn-primary" style={{ flex: 1, padding: "0.8rem" }}><Printer size={18} /> ચેક</button>
            </div>
          </div>
        </div>
      )}

      {/* INVOICE MODAL (Overlay) */}
      {showInvoiceModal && lastSavedData && (
        <div className="modal-overlay">
          <div id="invoice-print-area" className="glass-panel print-panel modal-content" style={{ padding: "0", maxWidth: "100%", width: "100%", margin: "0 auto", position: "relative", backgroundColor: "#f8fafc", overflowX: "auto", overflowY: "visible", paddingBottom: "2rem" }}>
            <button id="invoice-close-btn" className="hide-on-print" onClick={() => setShowInvoiceModal(false)} style={{ position: "fixed", right: "1rem", top: "1rem", background: "#fff", borderRadius: "50%", padding: "0.5rem", border: "1px solid #ccc", color: "var(--danger)", cursor: "pointer", zIndex: 9999, boxShadow: "0 4px 6px rgba(0,0,0,0.1)" }}><X size={24} /></button>

                                    {/* APMC EXACT FIT 14x16cm */}
                        {/* Format toggle for Direct Purchase */}
            {lastSavedData.purchaseType === 'Direct' && (
              <div className="hide-on-print" style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "8px", margin: "10px auto 14px auto", padding: "6px 14px", background: "#f1f5f9", borderRadius: "8px", border: "1px solid #cbd5e1", width: "fit-content" }}>
                <span style={{ fontSize: "12px", fontWeight: "bold", color: "#334155" }}>બિલ ફોર્મેટ:</span>
                <button 
                  type="button" 
                  onClick={() => setDirectBillFormat('modern')} 
                  style={{ 
                    padding: "4px 12px", 
                    fontSize: "12px", 
                    fontWeight: "bold", 
                    borderRadius: "6px", 
                    border: directBillFormat === 'modern' ? "2px solid var(--primary)" : "1px solid #cbd5e1", 
                    background: directBillFormat === 'modern' ? "var(--primary)" : "#fff", 
                    color: directBillFormat === 'modern' ? "#fff" : "#334155", 
                    cursor: "pointer" 
                  }}>
                  મોડર્ન ઇન્વોઇસ
                </button>
                <button 
                  type="button" 
                  onClick={() => setDirectBillFormat('gujarati')} 
                  style={{ 
                    padding: "4px 12px", 
                    fontSize: "12px", 
                    fontWeight: "bold", 
                    borderRadius: "6px", 
                    border: directBillFormat === 'gujarati' ? "2px solid var(--primary)" : "1px solid #cbd5e1", 
                    background: directBillFormat === 'gujarati' ? "var(--primary)" : "#fff", 
                    color: directBillFormat === 'gujarati' ? "#fff" : "#334155", 
                    cursor: "pointer" 
                  }}>
                  ગુજરાતી પાવતી (APMC સ્ટાઇલ)
                </button>
              </div>
            )}

            <div id="voucher-print-content">
            {lastSavedData.purchaseType === 'Direct' && directBillFormat === 'modern' ? (

            <div className="w-full print-area block" style={{ padding: "0.5rem", width: "100%", display: "flex", justifyContent: "center", marginBottom: "0" }}>
              <div className="w-full max-w-[13.2cm] mx-auto bg-white text-black border border-gray-300 shadow-md p-4 rounded-lg print:border-[1.5px] print:border-black print:shadow-none print:p-2 print:rounded-none print-font print-direct-container" style={{ fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif', width: "100%", maxWidth: "13.2cm", minHeight: "18.8cm", display: "flex", flexDirection: "column", justifyContent: "space-between", boxSizing: 'border-box' }}>
                <div>
                  <header className="flex items-start justify-between border-b-2 border-black" style={{ paddingBottom: '14px', marginBottom: '10px' }}>
                    <div>
                      <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight mb-0.5" style={{ fontFamily: 'ui-sans-serif, system-ui, sans-serif' }}>{voucherSettings.firmName || "Darshan seeds industries"}</h1>
                      <p className="text-xs text-neutral-700">{voucherSettings.firmAddress || "40+41, GIDC, Ganeshpur , Modasa, Arvalli"}</p>
                      <p className="text-xs text-neutral-700 font-semibold">Ph: {voucherSettings.mobileNumber || "9426846985"}</p>
                    </div>
                    <div className="text-right text-xs" style={{ paddingBottom: '8px', lineHeight: '1.35' }}>
                      <div className="text-[10px] uppercase tracking-widest text-neutral-500 font-bold">Voucher</div>
                      <div className="text-lg font-black text-black">#{(lastSavedData.voucherId && lastSavedData.voucherId !== 'NaN') ? lastSavedData.voucherId : (lastSavedData.dailyPurchaseId ? lastSavedData.dailyPurchaseId.split('-').pop() : '1')}</div>
                      <div className="mt-0.5 text-[10px] uppercase tracking-widest text-neutral-500 font-bold">Date</div>
                      <div className="font-bold text-sm text-black" style={{ paddingBottom: '4px' }}>{lastSavedData.date ? lastSavedData.date.split('-').reverse().join(' / ') : '    /    /૨૦૨'}</div>
                    </div>
                  </header>

                  <div className="inline-block rounded border border-black text-[11px] font-bold uppercase tracking-wider bg-neutral-100" style={{ fontFamily: 'ui-sans-serif, system-ui, sans-serif', marginTop: '2px', marginBottom: '12px', paddingTop: '2px', paddingBottom: '7px', paddingLeft: '10px', paddingRight: '10px', lineHeight: '1.25' }}>
                    Direct Purchase / સીધી ખરીદી
                  </div>

                  <section className="mt-1 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-neutral-500 font-bold mb-0.5">Farmer Name / વેચનારનું નામ</div>
                      <div className="font-bold text-sm text-black">{lastSavedData.farmerName}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-neutral-500 font-bold mb-0.5">Village / ગામ</div>
                      <div className="font-bold text-sm text-black">{lastSavedData.villageName || "-"}</div>
                    </div>
                  </section>

                  <section style={{ marginTop: '14px' }}>
                    <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-700 leading-normal" style={{ fontFamily: 'ui-sans-serif, system-ui, sans-serif', marginBottom: '10px', paddingBottom: '4px' }}>Items / વિગત</h2>
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr className="border-y-2 border-black bg-neutral-100 text-xs uppercase font-bold">
                          <th className="px-2 text-center w-8" style={{ paddingTop: '4px', paddingBottom: '9px' }}>#</th>
                          <th className="px-2 text-left" style={{ paddingTop: '4px', paddingBottom: '9px' }}>Variety</th>
                          <th className="px-2 text-right" style={{ paddingTop: '4px', paddingBottom: '9px' }}>Net Wt. (kg)</th>
                          <th className="px-2 text-right" style={{ paddingTop: '4px', paddingBottom: '9px' }}>Rate (₹)</th>
                          <th className="px-2 text-right" style={{ paddingTop: '4px', paddingBottom: '9px' }}>Amount (₹)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          let items = [];
                          try {
                            if (lastSavedData.itemsJSON) items = JSON.parse(lastSavedData.itemsJSON);
                            else if (lastSavedData.items) items = lastSavedData.items;
                          } catch(e) {}
                          
                          const minRows = 6;
                          const rows = [...items];
                          while (rows.length < minRows) rows.push(null);

                          return rows.map((it, idx) => {
                            if (!it) {
                              return (
                                <tr key={`empty-${idx}`} style={{ height: "20pt" }}>
                                  <td colSpan="5" style={{ border: "none", padding: "0" }}>&nbsp;</td>
                                </tr>
                              );
                            }

                            const deductionGrams = Number(it.deductionGrams) || 0;
                            const rawWt = Number(it.netWeight) || 0;
                            const wKg = Math.floor(rawWt - ((rawWt / 35.0) * (deductionGrams / 1000)));
                            const amt = calcItemAmount(wKg, it.purchaseRate);

                            return (
                              <tr key={idx} style={{ height: "21pt" }}>
                                <td className="px-2 text-center font-medium" style={{ paddingTop: '4px', paddingBottom: '4px', border: "none" }}>{idx + 1}</td>
                                <td className="px-2 font-bold" style={{ paddingTop: '4px', paddingBottom: '4px', border: "none" }}>મગફળી ({it.variety})</td>
                                <td className="px-2 text-right tabular-nums font-semibold" style={{ paddingTop: '4px', paddingBottom: '4px', border: "none" }}>{wKg}</td>
                                <td className="px-2 text-right tabular-nums font-semibold" style={{ paddingTop: '4px', paddingBottom: '4px', border: "none" }}>{Number(it.purchaseRate).toFixed(2)}</td>
                                <td className="px-2 text-right font-bold tabular-nums text-sm" style={{ paddingTop: '4px', paddingBottom: '4px', border: "none" }}>{amt.toLocaleString("en-IN")}</td>
                              </tr>
                            );
                          });
                        })()}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-black bg-neutral-100">
                          <td colSpan="4" className="px-2 text-right text-xs font-bold uppercase" style={{ paddingTop: '6px', paddingBottom: '6px' }}>Total Amount / કુલ રકમ</td>
                          <td className="px-2 text-right text-sm font-extrabold tabular-nums" style={{ paddingTop: '6px', paddingBottom: '6px' }}>
                            <span className="text-xs font-bold mr-1">₹</span>
                            {Math.floor(Number(lastSavedData.finalAmount)).toLocaleString("en-IN")}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </section>

                  <section className="mt-4 w-full sm:w-[92%]">
                    <h2 className="mb-1 text-xs font-bold uppercase tracking-widest text-neutral-700" style={{ fontFamily: 'ui-sans-serif, system-ui, sans-serif' }}>Payment Breakdown / ચુકવણી વિગત</h2>
                    <table className="w-full text-sm">
                      <tbody>
                        {lastSavedData.cashAmount > 0 && (
                          <tr className="border-b border-dashed border-neutral-300">
                            <td className="py-1 tabular-nums text-neutral-800 w-24">{lastSavedData.date ? lastSavedData.date.split('-').reverse().join('/') : ''}</td>
                            <td className="py-1 text-neutral-800 font-medium">Cash Payment (રોકડ)</td>
                            <td className="py-1 text-right tabular-nums font-bold">₹ {Math.floor(Number(lastSavedData.cashAmount)).toLocaleString("en-IN")}</td>
                          </tr>
                        )}
                        {lastSavedData.chequeAmount > 0 && (
                          <tr className="border-b border-dashed border-neutral-300">
                            <td className="py-1 tabular-nums text-neutral-800 w-24">{(lastSavedData.chequeDate || lastSavedData.date) ? (lastSavedData.chequeDate || lastSavedData.date).split('-').reverse().join('/') : ''}</td>
                            <td className="py-1 text-neutral-800 font-medium pr-2">
                              Cheque {lastSavedData.chequeNumber ? "#" + lastSavedData.chequeNumber : ""}
                              {lastSavedData.bankName ? " (" + lastSavedData.bankName + ")" : ""}
                            </td>
                            <td className="py-1 text-right tabular-nums font-bold">₹ {Math.floor(Number(lastSavedData.chequeAmount)).toLocaleString("en-IN")}</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </section>
                </div>

                <footer className="grid grid-cols-2 gap-8 text-xs pb-2 pt-4 leading-relaxed" style={{ marginTop: '12px' }}>
                  <div className="border-t border-black pt-2 text-center text-neutral-800 font-bold leading-relaxed">Farmer's Signature<br/>(વેચનારની સહી)</div>
                  <div className="border-t border-black pt-2 text-center text-neutral-800 font-bold leading-relaxed">For {voucherSettings.firmName || "Darshan seeds industries"}<br/>(ખરીદનારની સહી)</div>
                </footer>
              </div>
            </div>
) : ((() => {
  const renderClassicBill = (copyLabel, extraClass = "") => (
    <div style={{ width: "100%", maxWidth: "13.6cm", minHeight: "auto", height: "auto", boxSizing: "border-box", margin: "0 auto", padding: "0.2cm 0.35cm", backgroundColor: "#fff", color: "#000", fontFamily: "sans-serif", position: "relative", overflow: "visible" }} className={`print-apmc-container ${extraClass}`}>
              {/* Header Section */}
              {lastSavedData.purchaseType === 'Direct' ? (
                <>
                  <div style={{ position: "relative", marginBottom: "8px", color: "#000", borderBottom: "1px solid #000", paddingBottom: "4px", minHeight: "2.2cm" }}>
                    <div style={{ position: "absolute", left: 0, top: 0 }}>
                      <img src="/new-logo.png" style={{ width: "2.1cm", height: "2.1cm", objectFit: "contain", backgroundColor: "#fff", display: "block" }} alt="Logo" />
                    </div>
                    <div style={{ width: "100%", textAlign: "center", lineHeight: "1.2", paddingTop: "5px" }}>
                      <div style={{ fontSize: "20pt", fontWeight: "bold", letterSpacing: "1px" }} className="print-dark">દર્શન સીડ્સ ઇન્ડસ્ટ્રીઝ</div>
                      <div style={{ fontSize: "12pt", fontWeight: "bold", marginTop: "4px" }} className="print-dark">ખેતીવાડી ઉત્પન્ન સીધી ખરીદી બિલ</div>
                    </div>
                  </div>
                  
                  <div style={{ fontSize: "9pt", lineHeight: "1.4", marginBottom: "6px", color: "#000" }} className="print-dark">
                    <div style={{ display: "flex", marginBottom: "2px" }}>
                      <span style={{ fontWeight: "bold", width: "3cm" }}>વેચનારનું નામ :</span>
                      <span>{lastSavedData.farmerName}</span>
                    </div>
                    {lastSavedData.villageName && (
                      <div style={{ display: "flex", marginBottom: "2px" }}>
                        <span style={{ fontWeight: "bold", width: "3cm" }}>ગામ :</span>
                        <span>{lastSavedData.villageName}</span>
                      </div>
                    )}
                    
                    <div style={{ display: "flex", alignItems: "center", marginTop: "4px" }}>
                      <span style={{ fontWeight: "bold", width: "1.5cm" }}>NO. :</span>
                      <span style={{ fontSize: "11pt", fontWeight: "bold", width: "3.5cm" }} className="print-dark">{lastSavedData.voucherId}</span>
                      <span style={{ fontWeight: "bold", marginRight: "10px" }}>તારીખ :</span>
                      <span>{lastSavedData.date ? lastSavedData.date.split('-').reverse().join('/') : '    /    /૨૦૨'}</span>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ textAlign: "center", paddingBottom: "2px", marginBottom: "4px" }}>
                    <h1 style={{ fontSize: "16pt", fontWeight: "bold", margin: "0", color: "#000", letterSpacing: "0.5px" }} className="print-dark">
                      ખેતીવાડી ઉત્પન્ન બજાર સમિતિ, મોડાસા.
                    </h1>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "6px", color: "#000", minHeight: "44px" }}>
                    <div style={{ display: "flex", alignItems: "center" }}>
                      <span style={{ fontSize: "14pt", fontWeight: "bold", marginRight: "6px" }} className="print-dark">NO.</span>
                      <div style={{ border: "2px solid #000", padding: "1px 14px 6px 14px", borderRadius: "8px" }}>
                        <span style={{ fontSize: "16pt", fontWeight: "bold" }} className="print-dark">{(lastSavedData.voucherId && lastSavedData.voucherId !== 'NaN') ? lastSavedData.voucherId : (lastSavedData.dailyPurchaseId ? lastSavedData.dailyPurchaseId.split('-').pop() : '1')}</span>
                      </div>
                    </div>
                    
                    <div style={{ flex: 1, textAlign: "center", fontSize: "9.5pt", lineHeight: "1.35", fontWeight: "bold" }} className="print-dark">
                      <div style={{ fontSize: "8.5pt" }}>(જુઓ ઉપવિધિ ૩૬ (૨))</div>
                      <div>વેચાણના આંકડાની રોકડ પાવતી (બીલ)</div>
                      <div>{copyLabel}</div>
                    </div>

                    <div style={{ width: "95px" }}></div>
                  </div>

                  <div style={{ fontSize: "9.5pt", lineHeight: "1.75", marginBottom: "10px", color: "#000" }} className="print-dark">
                    <div style={{ display: "flex", alignItems: "baseline", marginBottom: "2px" }}>
                      <div style={{ fontWeight: "bold", width: "4.6cm" }}>જનરલ કમીશન એજન્ટનું નામ :</div>
                      <div></div>
                    </div>
                    <div style={{ display: "flex", alignItems: "baseline", marginBottom: "2px" }}>
                      <div style={{ fontWeight: "bold", width: "4.6cm" }}>ખરીદનારનું નામ અને સરનામું :</div>
                      <div style={{ fontWeight: "bold" }}>દર્શન સીડ્સ ઇન્ડસ્ટ્રીઝ</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "baseline", marginBottom: "2px" }}>
                      <div style={{ fontWeight: "bold", width: "4.6cm" }}>વેચનારનું નામ અને સરનામું :</div>
                      <div>{lastSavedData.farmerName} {lastSavedData.villageName ? `, ${lastSavedData.villageName}` : ''}</div>
                    </div>
                    <div style={{ display: "flex", marginTop: "2px", alignItems: "baseline" }}>
                      <div style={{ fontWeight: "bold", width: "4.6cm" }}>કબાલા નંબર :</div>
                      <div><span style={{ fontWeight: "bold" }}>તારીખ :</span> &nbsp;&nbsp;&nbsp;&nbsp; {lastSavedData.date ? lastSavedData.date.split('-').reverse().join('/') : '    /    /૨૦૨'}</div>
                    </div>
                  </div>
                </>
              )}

              {/* APMC Table Section */}
              <table style={{ width: "100%", borderCollapse: "collapse", border: "2px solid #000", marginBottom: "4px", fontSize: "9pt", color: "#000" }} className="print-dark">
                <thead>
                  <tr>
                    <th rowSpan="2" style={{ border: "1px solid #000", padding: "2px", width: "32%" }}>ઉત્પન્નની જાત</th>
                    <th colSpan="3" style={{ border: "1px solid #000", padding: "2px", textAlign: "center", width: "24%" }}>વજન</th>
                    <th colSpan="2" style={{ border: "1px solid #000", padding: "2px", textAlign: "center", width: "22%" }}>ભાવ</th>
                    <th colSpan="2" style={{ border: "1px solid #000", padding: "2px", textAlign: "center", width: "22%" }}>કુલ કિંમત</th>
                  </tr>
                  <tr>
                    <th style={{ borderTop: "1px solid #000", borderBottom: "1px solid #000", borderLeft: "1px solid #000", borderRight: "none", padding: "1px", textAlign: "center", fontSize: "8pt", width: "8%" }}>કવી.</th>
                    <th style={{ borderTop: "1px solid #000", borderBottom: "1px solid #000", borderLeft: "none", borderRight: "none", padding: "1px", textAlign: "center", fontSize: "8pt", width: "8%" }}>કીલો</th>
                    <th style={{ borderTop: "1px solid #000", borderBottom: "1px solid #000", borderLeft: "none", borderRight: "1px solid #000", padding: "1px", textAlign: "center", fontSize: "8pt", width: "8%" }}>ગ્રામ</th>
                    <th style={{ border: "1px solid #000", padding: "1px", textAlign: "center", fontSize: "8pt", width: "16%" }}>રૂ.</th>
                    <th style={{ border: "1px solid #000", padding: "1px", textAlign: "center", fontSize: "8pt", width: "6%" }}>પૈસા</th>
                    <th style={{ border: "1px solid #000", padding: "1px", textAlign: "center", fontSize: "8pt", width: "16%" }}>રૂ.</th>
                    <th style={{ border: "1px solid #000", padding: "1px", textAlign: "center", fontSize: "8pt", width: "6%" }}>પૈસા</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    let items = [];
                    try {
                      if (lastSavedData.itemsJSON) items = JSON.parse(lastSavedData.itemsJSON);
                      else if (lastSavedData.items) items = lastSavedData.items;
                    } catch(e) {}
                    
                    const minRows = lastSavedData.purchaseType === 'Direct' ? 10 : 8;
                    const rows = [...items];
                    while(rows.length < minRows) rows.push(null);

                    return rows.map((it, idx) => {
                      if(!it) return (
                        <tr key={`empty-${idx}`} style={{ height: "19pt" }}>
                          <td style={{ borderLeft: "1px solid #000", borderRight: "1px solid #000", borderTop: "none", borderBottom: "none" }}></td>
                          <td colSpan="3" style={{ borderLeft: "1px solid #000", borderRight: "1px solid #000", borderTop: "none", borderBottom: "none" }}></td>
                          <td style={{ borderLeft: "1px solid #000", borderRight: "1px solid #000", borderTop: "none", borderBottom: "none" }}></td>
                          <td style={{ borderLeft: "1px solid #000", borderRight: "1px solid #000", borderTop: "none", borderBottom: "none" }}></td>
                          <td style={{ borderLeft: "1px solid #000", borderRight: "1px solid #000", borderTop: "none", borderBottom: "none" }}></td>
                          <td style={{ borderLeft: "1px solid #000", borderRight: "1px solid #000", borderTop: "none", borderBottom: "none" }}></td>
                        </tr>
                      );
                      
                      const deduction = Number(it.deductionGrams) || 0;
                      const rawWt = Number(it.netWeight) || 0;
                      const itWeight = Math.floor(rawWt - ((rawWt / 35.0) * (deduction / 1000)));
                      const itAmount = calcItemAmount(itWeight, it.purchaseRate);

                      const wKg = Math.floor(itWeight);
                      const kvi = Math.floor(wKg / 100);
                      const kilo = wKg % 100;
                      
                      const rateStr = Number(it.purchaseRate).toFixed(2);
                      const [rRs, rPs] = rateStr.split('.');
                      
                      const amtStr = Number(itAmount).toFixed(2);
                      const [aRs, aPs] = amtStr.split('.');

                      return (
                        <tr key={idx} style={{ height: "20pt", textAlign: "center", fontWeight: "bold", fontSize: "10.5pt" }}>
                          <td style={{ border: "1px solid #000", padding: "1px", textAlign: "left", borderTop: idx===0?"1px solid #000":"none", borderBottom:"none" }}>મગફળી ({it.variety})</td>
                          <td colSpan="3" style={{ borderLeft: "1px solid #000", borderRight: "1px solid #000", borderTop: idx===0?"1px solid #000":"none", borderBottom: "none", padding: "1px" }}>
                            {wKg}
                          </td>
                          <td style={{ borderLeft: "1px solid #000", borderRight: "1px solid #000", borderTop: idx===0?"1px solid #000":"none", borderBottom: "none", padding: "1px" }}>{rRs}</td>
                          <td style={{ borderLeft: "1px solid #000", borderRight: "1px solid #000", borderTop: idx===0?"1px solid #000":"none", borderBottom: "none", padding: "1px" }}>{rPs || '00'}</td>
                          <td style={{ borderLeft: "1px solid #000", borderRight: "1px solid #000", borderTop: idx===0?"1px solid #000":"none", borderBottom: "none", padding: "1px" }}>{aRs}</td>
                          <td style={{ borderLeft: "1px solid #000", borderRight: "1px solid #000", borderTop: idx===0?"1px solid #000":"none", borderBottom: "none", padding: "1px" }}>{aPs || '00'}</td>
                        </tr>
                      );
                    });
                  })()}
                  
                  {/* Footer Line explicitly to cap the open columns */}
                  <tr>
                    <td colSpan="4" style={{ borderTop: "1px solid #000" }}></td>
                    <td colSpan="2" style={{ borderTop: "1px solid #000" }}></td>
                    <td colSpan="2" style={{ borderTop: "1px solid #000" }}></td>
                  </tr>

                  {/* Summary rows */}
                  <tr style={{ height: "18pt" }}>
                    <td colSpan="4" rowSpan={lastSavedData.purchaseType === 'Direct' ? 3 : 5} style={{ border: "1px solid #000", borderRight: "none", verticalAlign: "top", padding: "0px", position: "relative" }}>
                      <div style={{ height: "20pt", display: "flex", alignItems: "center", borderBottom: "1px solid #000", padding: "0 2px 3px 2px", fontSize: "9pt", fontWeight: "bold", boxSizing: "border-box", position: "relative", zIndex: 2, backgroundColor: "#fff" }}>
                        રોકડ: ₹{Math.floor(Number(lastSavedData.cashAmount) || 0)} &nbsp;|&nbsp; ચેક: ₹{Math.floor(Number(lastSavedData.chequeAmount) || 0)}
                      </div>
                      <div style={{ height: "20pt", display: "flex", alignItems: "center", borderBottom: "1px solid #000", padding: "0 2px 3px 2px", fontWeight: "bold", boxSizing: "border-box", position: "relative", zIndex: 2 }}>
                        GSTIN,
                      </div>
                      
                      <div style={{ padding: "0 2px", position: "absolute", bottom: "10px", left: "2px", fontWeight: "bold", zIndex: 2 }}>વેચનારની સહી...</div>
                      <hr style={{ borderTop: "1px solid #000", margin: "0", position: "absolute", bottom: "8px", left: "2px", width: "65%", zIndex: 2 }} />
                      {/* Logo positioned lower so it never overlaps Cash/Cheque row */}
                      {lastSavedData.purchaseType !== 'Direct' && (
                        <div style={{ position: "absolute", right: "6px", bottom: "3px", zIndex: 1 }}>
                          <img src="/apmc-logo.png" style={{ width: "1.85cm", height: "1.85cm", objectFit: "contain", backgroundColor: "transparent", display: "block" }} alt="APMC Logo" />
                        </div>
                      )}
                    </td>
                    <td colSpan="2" style={{ borderBottom: "1px solid #000", borderLeft: "1px solid #000", borderRight: "1px solid #000", padding: "2px", textAlign: "right", fontWeight: "bold", fontSize: "9pt" }}>ટોટલ...</td>
                    <td colSpan="2" style={{ borderBottom: "1px solid #000", borderRight: "1px solid #000", padding: "2px" }}></td>
                  </tr>
                  <tr style={{ height: "18pt" }}>
                    <td colSpan="2" style={{ borderBottom: "1px solid #000", borderLeft: "1px solid #000", borderRight: "1px solid #000", padding: "2px", textAlign: "right", fontWeight: "bold", fontSize: "9pt" }}>કપાતની વિગત..</td>
                    <td colSpan="2" style={{ borderBottom: "1px solid #000", borderRight: "1px solid #000", padding: "2px" }}></td>
                  </tr>
                  {lastSavedData.purchaseType !== 'Direct' && (
                    <>
                      <tr style={{ height: "18pt" }}>
                        <td colSpan="2" style={{ borderBottom: "1px solid #000", borderLeft: "1px solid #000", borderRight: "1px solid #000", padding: "2px", textAlign: "right", fontWeight: "bold", fontSize: "9pt" }}>કમીશન...</td>
                        <td colSpan="2" style={{ borderBottom: "1px solid #000", borderRight: "1px solid #000", padding: "2px" }}></td>
                      </tr>
                      <tr style={{ height: "18pt" }}>
                        <td colSpan="2" style={{ borderBottom: "1px solid #000", borderLeft: "1px solid #000", borderRight: "1px solid #000", padding: "2px", textAlign: "right", fontWeight: "bold", fontSize: "9pt" }}>દલાલી...</td>
                        <td colSpan="2" style={{ borderBottom: "1px solid #000", borderRight: "1px solid #000", padding: "2px" }}></td>
                      </tr>
                    </>
                  )}
                  {lastSavedData.purchaseType !== 'Direct' && (
                    <tr style={{ height: "18pt" }}>
                      <td colSpan="2" style={{ borderBottom: "1px solid #000", borderLeft: "1px solid #000", borderRight: "1px solid #000", padding: "2px", textAlign: "right", fontWeight: "bold", fontSize: "9pt" }}>કુલ...</td>
                      <td colSpan="2" style={{ borderBottom: "1px solid #000", borderRight: "1px solid #000", padding: "2px" }}></td>
                    </tr>
                  )}
                  {/* Row 6: The bottom row containing thumb impression and final amount */}
                  <tr style={{ height: "24pt" }}>
                    {lastSavedData.purchaseType !== 'Direct' ? (
                      <>
                        <td colSpan="1" style={{ borderBottom: "1px solid #000", borderLeft: "1px solid #000", borderRight: "1px solid #000", padding: "2px", position: "relative", verticalAlign: "bottom" }}>
                          <div style={{ fontWeight: "bold", fontSize: "9pt", lineHeight: "1.2", paddingBottom: "2px" }}>
                            અથવા અંગુઠાનું<br/>નિશાન
                          </div>
                        </td>
                        <td colSpan="5" style={{ borderBottom: "1px solid #000", borderRight: "1px solid #000", padding: "2px", textAlign: "right", fontWeight: "bold", fontSize: "11pt", verticalAlign: "middle" }}>
                          કપાત બાદ ચોખ્ખી ચૂકવવાની રકમ
                        </td>
                      </>
                    ) : (
                      <td colSpan="2" style={{ borderBottom: "1px solid #000", borderRight: "1px solid #000", padding: "2px", textAlign: "right", fontWeight: "bold", fontSize: "12pt", verticalAlign: "middle" }}>
                        ચોખ્ખી ચૂકવવાની રકમ
                      </td>
                    )}
                    <td colSpan="2" style={{ borderBottom: "1px solid #000", borderRight: "1px solid #000", padding: "2px", fontWeight: "bold", textAlign: "center", fontSize: "11pt", verticalAlign: "middle" }}>
                      {Math.floor(Number(lastSavedData.finalAmount))}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* APMC Bottom Signatures */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: "12px", padding: "0 4px", color: "#000" }} className="print-dark">
                <div style={{ zIndex: 1, paddingBottom: "2px" }}>
                  <div style={{ display: "flex", alignItems: "center" }}>
                    {lastSavedData.purchaseType !== 'Direct' && (
                      <div style={{ fontWeight: "bold", fontSize: "8pt", lineHeight: "1.2" }}>
                        ખરીદનારે/જ.ક.એજન્ટે<br/>ભરવાની માર્કેટ ફીની રકમ
                      </div>
                    )}
                  </div>
                </div>
                <div style={{ zIndex: 1, fontWeight: "bold", fontSize: "9.5pt", paddingBottom: "2px", textAlign: "right" }}>
                  {lastSavedData.purchaseType === 'Direct' ? 'For, દર્શન સીડ્સ ઇન્ડસ્ટ્રીઝ' : 'ખરીદનાર અથવા તેના એજન્ટની સહી.'}
                </div>
              </div>
            </div>
  );
  return (
    <>
      {renderClassicBill("વેચનાર માટે")}
      {lastSavedData.purchaseType !== 'Direct' && renderClassicBill("બજાર સમિતિ નકલ", "apmc-second-copy")}
    </>
  );
})())}
            </div>
            <div className="hide-on-print" style={{ maxWidth: "440px", margin: "0 auto", marginTop: "1rem", display: "flex", flexDirection: "column", gap: "0.8rem", borderTop: "2px dashed #cbd5e1", paddingTop: "0.8rem" }}>
              <div style={{ display: "flex", gap: "1rem" }}>
              <button
                type="button"
                disabled={isGeneratingPdf}
                onClick={() => {
                  const firmName = voucherSettings.firmName || "દર્શન સીડ્સ ઇન્ડસ્ટ્રીઝ";
                  const dmy = lastSavedData.date ? lastSavedData.date.split('-').reverse().join('/') : '';
                  const amt = Math.floor(Number(lastSavedData.finalAmount) || 0).toLocaleString('en-IN');
                  const wt = Math.floor(Number(lastSavedData.finalWeight) || 0);
                  const msg = `શ્રી ${lastSavedData.farmerName},\nતમારું મગફળી ખરીદી બિલ નં. #${lastSavedData.voucherId} (તારીખ: ${dmy}) કુલ રકમ ₹${amt} (વજન: ${wt} kg) તૈયાર થયું છે.\nઆભાર, ${firmName}`;
                  const fname = `Bill_${lastSavedData.voucherId || '0'}_${(lastSavedData.farmerName || 'Farmer').trim()}.pdf`;
                  shareElementAsPdfWhatsApp(".print-direct-container, .print-apmc-container", fname, msg, lastSavedData.mobileNumber);
                }}
                className="btn"
                style={{ flex: 1, background: "#25D366", color: "white", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.4rem" }}
              >
                <Share2 size={18} /> {isGeneratingPdf ? "PDF બની રહી છે..." : "WhatsApp"}
              </button>
              <button type="button" disabled={isPrintingPdf} onClick={handlePrintVoucher} className="btn btn-primary" style={{ flex: 1 }}><Printer size={18} /> {isPrintingPdf ? "તૈયાર થઈ રહ્યું છે..." : "પ્રિન્ટ"}</button>
              </div>

              {/* REMOTE PRINT TO OFFICE PC / RIPAL'S PC */}
              <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.6rem", flexWrap: "wrap" }}>
                <button
                  type="button"
                  disabled={!!remotePrintSending}
                  onClick={() => sendRemotePrintJob("Office PC", "invoice", lastSavedData)}
                  className="btn btn-outline"
                  style={{ flex: 1, padding: "0.5rem", fontSize: "0.82rem", borderColor: "#0284c7", color: "#0284c7", fontWeight: "700", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.35rem" }}
                >
                  <Monitor size={15} /> {remotePrintSending === "Office PC" ? "મોકલી રહ્યા છીએ..." : "Office PC પર પ્રિન્ટ"}
                </button>
                <button
                  type="button"
                  disabled={!!remotePrintSending}
                  onClick={() => sendRemotePrintJob("Ripal's PC", "invoice", lastSavedData)}
                  className="btn btn-outline"
                  style={{ flex: 1, padding: "0.5rem", fontSize: "0.82rem", borderColor: "#7c3aed", color: "#7c3aed", fontWeight: "700", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.35rem" }}
                >
                  <Monitor size={15} /> {remotePrintSending === "Ripal's PC" ? "મોકલી રહ્યા છીએ..." : "Ripal's PC પર પ્રિન્ટ"}
                </button>
              </div>
              {remotePrintToast && (
                <div style={{ marginTop: "0.5rem", padding: "0.45rem 0.75rem", background: "#dcfce7", color: "#166534", borderRadius: "6px", fontSize: "0.85rem", fontWeight: "700", textAlign: "center" }}>
                  {remotePrintToast}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CHEQUE PRINT MODAL */}
      {showChequeModal && lastSavedData && (
        <div className="modal-overlay">
          <div className="glass-panel print-panel modal-content" style={{ padding: "2rem", maxWidth: "900px", width: "95%", margin: "0 auto", position: "relative", backgroundColor: "#ffffff", overflow: "visible" }}>
            <button className="hide-on-print" onClick={() => setShowChequeModal(false)} style={{ position: "absolute", right: "1rem", top: "1rem", background: "none", border: "none", color: "var(--danger)", cursor: "pointer", zIndex: 10 }}><X size={24} /></button>
            
            <h2 className="hide-on-print" style={{marginBottom: "1rem", color: "var(--primary)", marginTop: "1rem"}}>ચેક પ્રિન્ટ પ્રિવ્યૂ</h2>
            <p className="hide-on-print" style={{fontSize: "0.9rem", color: "#555", marginBottom: "2rem"}}>નોંધ: આ પ્રિવ્યૂ છે. પ્રિન્ટ આપશો ત્યારે બેકગ્રાઉન્ડ છુપાઈ જશે અને માત્ર અક્ષરો જ પ્રિન્ટ થશે. સેટિંગ્સમાંથી જગ્યા (માર્જિન) સેટ કરી શકાશે.</p>

            <div style={{ width: "100%", overflowX: "auto", paddingBottom: "1rem" }} className="hide-on-print">
              <div id="cheque-print-area" style={{ position: "relative", width: "20.3cm", height: "8.9cm", border: "1px dashed #ccc", backgroundColor: "#fdfdfd", fontFamily: "monospace", fontSize: "14px", color: "black", overflow: "visible" }}>
                <div className="cheque-field" style={{ position: "absolute", top: `${chequeSettings.dateTop}cm`, left: `${chequeSettings.dateLeft}cm`, letterSpacing: `${chequeSettings.dateCharSpacing}px` }}>
                  {(lastSavedData.chequeDate || lastSavedData.date).split('-').reverse().join('')}
                </div>
                <div className="cheque-field" style={{ position: "absolute", top: `${chequeSettings.payeeTop}cm`, left: `${chequeSettings.payeeLeft}cm` }}>
                  {lastSavedData.farmerName}
                </div>
                <div className="cheque-field" style={{ position: "absolute", top: `${chequeSettings.amountWordsTop}cm`, left: `${chequeSettings.amountWordsLeft}cm`, width: `${chequeSettings.amountWordsWidth}cm`, lineHeight: "1.8" }}>
                  Rupees {numberToWords(Math.floor(Number(lastSavedData.chequeAmount)))}
                </div>
                <div className="cheque-field" style={{ position: "absolute", top: `${chequeSettings.amountNumTop}cm`, left: `${chequeSettings.amountNumLeft}cm` }}>
                  **{Math.floor(Number(lastSavedData.chequeAmount)).toLocaleString('en-IN')}/-
                </div>
              </div>
            </div>

            {/* Print Only Layout */}
            <div id="cheque-print-only" style={{ display: "none" }} className="show-on-print">
              <div style={{ position: "relative", width: "20.3cm", height: "8.9cm", fontFamily: "monospace", fontSize: "14px", color: "black", overflow: "visible" }}>
                <div style={{ position: "absolute", top: `${chequeSettings.dateTop}cm`, left: `${chequeSettings.dateLeft}cm`, letterSpacing: `${chequeSettings.dateCharSpacing}px` }}>
                  {(lastSavedData.chequeDate || lastSavedData.date).split('-').reverse().join('')}
                </div>
                <div style={{ position: "absolute", top: `${chequeSettings.payeeTop}cm`, left: `${chequeSettings.payeeLeft}cm` }}>
                  {lastSavedData.farmerName}
                </div>
                <div style={{ position: "absolute", top: `${chequeSettings.amountWordsTop}cm`, left: `${chequeSettings.amountWordsLeft}cm`, width: `${chequeSettings.amountWordsWidth}cm`, lineHeight: "1.8" }}>
                  Rupees {numberToWords(Math.floor(Number(lastSavedData.chequeAmount)))}
                </div>
                <div style={{ position: "absolute", top: `${chequeSettings.amountNumTop}cm`, left: `${chequeSettings.amountNumLeft}cm` }}>
                  **{Math.floor(Number(lastSavedData.chequeAmount)).toLocaleString('en-IN')}/-
                </div>
              </div>
            </div>

            <div className="hide-on-print" style={{ marginTop: "1.5rem", display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <button type="button" onClick={() => window.print()} className="btn btn-primary" style={{ flex: 1 }}><Printer size={18} /> ચેક પ્રિન્ટ કરો</button>
              <button
                type="button"
                disabled={!!remotePrintSending}
                onClick={() => sendRemotePrintJob("Office PC", "cheque", lastSavedData)}
                className="btn btn-outline"
                style={{ padding: "0.6rem 0.9rem", fontSize: "0.85rem", borderColor: "#0284c7", color: "#0284c7", fontWeight: "700", display: "flex", alignItems: "center", gap: "0.35rem" }}
              >
                <Monitor size={15} /> Office PC
              </button>
              <button
                type="button"
                disabled={!!remotePrintSending}
                onClick={() => sendRemotePrintJob("Ripal's PC", "cheque", lastSavedData)}
                className="btn btn-outline"
                style={{ padding: "0.6rem 0.9rem", fontSize: "0.85rem", borderColor: "#7c3aed", color: "#7c3aed", fontWeight: "700", display: "flex", alignItems: "center", gap: "0.35rem" }}
              >
                <Monitor size={15} /> Ripal's PC
              </button>
            </div>
            {remotePrintToast && (
              <div className="hide-on-print" style={{ marginTop: "0.5rem", padding: "0.45rem 0.75rem", background: "#dcfce7", color: "#166534", borderRadius: "6px", fontSize: "0.85rem", fontWeight: "700", textAlign: "center" }}>
                {remotePrintToast}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PAYMENT RECEIPT MODAL */}
      {showPaymentReceiptModal && selectedPaymentReceipt && (
        <div className="modal-overlay">
          <div className="glass-panel animate-fade-in" style={{ padding: "1.5rem", maxWidth: "550px", width: "95%", maxHeight: "95vh", overflowY: "auto", backgroundColor: "#ffffff" }}>
            <div className="hide-on-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h2 style={{ color: "var(--primary)", margin: 0, fontSize: "1.2rem" }}>
                {selectedPaymentReceipt.paymentType === 'Payment' ? 'ચુકવણી વાઉચર પાવતી' : 'આવક રસીદ પાવતી'}
              </h2>
              <button
                type="button"
                onClick={() => setShowPaymentReceiptModal(false)}
                className="btn btn-outline"
                style={{ padding: "0.4rem" }}
              >
                <X size={18} />
              </button>
            </div>

            {/* PRINTABLE RECEIPT SLIP AREA */}
            <div
              id="payment-receipt-print-area"
              style={{
                border: "2px solid #000",
                borderRadius: "6px",
                padding: "16px 20px",
                backgroundColor: "#fff",
                color: "#000",
                fontFamily: "sans-serif",
                position: "relative"
              }}
            >
              {/* SLIP TOP HEADER */}
              <div style={{ textAlign: "center", borderBottom: "1.5px solid #000", paddingBottom: "10px", marginBottom: "12px" }}>
                <div style={{ fontSize: "11px", fontWeight: "bold", color: "#b91c1c" }}>॥ શ્રી ગણેશાય નમઃ ॥</div>
                <div style={{ fontSize: "20px", fontWeight: "900", letterSpacing: "0.5px", marginTop: "2px" }}>
                  🌾 {voucherSettings.firmName || "દર્શન સીડ્સ ઇન્ડસ્ટ્રીઝ"}
                </div>
                <div style={{ fontSize: "11px", color: "#444", marginTop: "2px" }}>
                  ખાતર, બિયારણ અને મગફળીના જથ્થાબંધ વેપારી
                </div>
                <div style={{ marginTop: "6px" }}>
                  <span style={{
                    display: "inline-block",
                    padding: "3px 14px",
                    borderRadius: "4px",
                    fontWeight: "900",
                    fontSize: "13px",
                    letterSpacing: "0.5px",
                    background: selectedPaymentReceipt.paymentType === 'Payment' ? "#fee2e2" : "#dcfce7",
                    color: selectedPaymentReceipt.paymentType === 'Payment' ? "#b91c1c" : "#166534",
                    border: "1px solid #000"
                  }}>
                    {selectedPaymentReceipt.paymentType === 'Payment' ? '🔴 ચુકવણી વાઉચર (PAYMENT VOUCHER)' : '🟢 આવક પાવતી (RECEIPT VOUCHER)'}
                  </span>
                </div>
              </div>

              {/* VOUCHER NO & DATE */}
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", borderBottom: "1px dashed #666", paddingBottom: "8px", marginBottom: "10px" }}>
                <div>
                  <strong>વાઉચર નં:</strong> <span style={{ fontSize: "13px", fontWeight: "bold" }}>#{selectedPaymentReceipt.receiptNo}</span>
                </div>
                <div>
                  <strong>તારીખ:</strong> {selectedPaymentReceipt.date ? selectedPaymentReceipt.date.split('-').reverse().join('/') : ''}
                </div>
              </div>

              {/* PARTY DETAILS */}
              <div style={{ fontSize: "13px", lineHeight: "1.6", marginBottom: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>
                    <strong>શ્રી:</strong> <span style={{ fontSize: "14px", fontWeight: "800" }}>{selectedPaymentReceipt.partyName}</span>
                    {selectedPaymentReceipt.villageName && <span> ({selectedPaymentReceipt.villageName})</span>}
                  </span>
                  {selectedPaymentReceipt.mobileNumber && (
                    <span style={{ fontSize: "12px", color: "#444" }}>મો. {selectedPaymentReceipt.mobileNumber}</span>
                  )}
                </div>
                {selectedPaymentReceipt.referenceBillNo && (
                  <div style={{ fontSize: "12px", color: "#333", marginTop: "2px" }}>
                    <strong>સંદર્ભ ખરીદી બિલ નં:</strong> #{selectedPaymentReceipt.referenceBillNo}
                  </div>
                )}
                {selectedPaymentReceipt.remarks && (
                  <div style={{ fontSize: "12px", color: "#333", marginTop: "2px" }}>
                    <strong>વિગત:</strong> {selectedPaymentReceipt.remarks}
                  </div>
                )}
              </div>

              {/* AMOUNT BOX */}
              <div style={{
                background: "#f8fafc",
                border: "1.5px solid #000",
                borderRadius: "6px",
                padding: "10px 14px",
                marginBottom: "12px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}>
                <div>
                  <div style={{ fontSize: "11px", fontWeight: "bold", textTransform: "uppercase" }}>
                    {selectedPaymentReceipt.paymentType === 'Payment' ? 'ચૂકવેલ રકમ' : 'મળેલ રકમ'}
                  </div>
                  <div style={{ fontSize: "11px", color: "#555", marginTop: "2px" }}>
                    અંકે રૂપિયા: {numberToWords(Number(selectedPaymentReceipt.amount))}
                  </div>
                </div>
                <div style={{ fontSize: "22px", fontWeight: "900" }}>
                  ₹ {Number(selectedPaymentReceipt.amount).toLocaleString('en-IN')}
                </div>
              </div>

              {/* PAYMENT MODE DETAILS */}
              <div style={{ fontSize: "12px", marginBottom: "20px", background: "#fdfdfd", padding: "6px 8px", border: "1px dotted #888" }}>
                <div><strong>માધ્યમ:</strong> {selectedPaymentReceipt.paymentMode}</div>
                {selectedPaymentReceipt.paymentMode === 'Cheque' && (
                  <div style={{ marginTop: "3px" }}>
                    <strong>ચેક નં:</strong> {selectedPaymentReceipt.chequeNumber || '—'} &nbsp;|&nbsp; 
                    <strong>તા:</strong> {selectedPaymentReceipt.chequeDate ? selectedPaymentReceipt.chequeDate.split('-').reverse().join('/') : ''} &nbsp;|&nbsp; 
                    <strong>બેંક:</strong> {selectedPaymentReceipt.bankName || '—'}
                  </div>
                )}
              </div>

              {/* SIGNATURES */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: "30px", paddingTop: "10px", fontSize: "12px" }}>
                <div style={{ textAlign: "center", width: "40%" }}>
                  <div style={{ borderTop: "1px solid #000", paddingTop: "4px", fontWeight: "bold" }}>
                    {selectedPaymentReceipt.paymentType === 'Payment' ? 'નાણાં સ્વીકારનારની સહી' : 'નાણાં આપનારની સહી'}
                  </div>
                </div>
                <div style={{ textAlign: "center", width: "45%" }}>
                  <div style={{ borderTop: "1px solid #000", paddingTop: "4px", fontWeight: "bold" }}>
                    For {voucherSettings.firmName || "દર્શન સીડ્સ ઇન્ડસ્ટ્રીઝ"}<br/>
                    (અધિકૃત સહી)
                  </div>
                </div>
              </div>
            </div>

            {/* ACTION BUTTONS (HIDE ON PRINT) */}
            <div className="hide-on-print" style={{ display: "flex", gap: "0.75rem", marginTop: "1.2rem" }}>
              <button
                type="button"
                onClick={handlePrintPaymentReceipt}
                className="btn btn-primary"
                style={{ flex: 1, padding: "0.65rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.4rem" }}
              >
                <Printer size={16} /> પ્રિન્ટ પહોંચ (A5)
              </button>

              <button
                type="button"
                disabled={isGeneratingPdf}
                onClick={() => {
                  const firmName = voucherSettings.firmName || "દર્શન સીડ્સ ઇન્ડસ્ટ્રીઝ";
                  const dmy = selectedPaymentReceipt.date ? selectedPaymentReceipt.date.split('-').reverse().join('/') : '';
                  const amt = Number(selectedPaymentReceipt.amount || 0).toLocaleString('en-IN');
                  const msg = `શ્રી ${selectedPaymentReceipt.partyName},\nતમારી ${selectedPaymentReceipt.paymentType === 'Payment' ? 'ચુકવણી પાવતી' : 'આવક રસીદ'} નં. #${selectedPaymentReceipt.receiptNo} (તારીખ: ${dmy}) રકમ ₹${amt} (${selectedPaymentReceipt.paymentMode}) તૈયાર થઈ છે.\nઆભાર, ${firmName}`;
                  const fname = `Receipt_${selectedPaymentReceipt.receiptNo || '0'}_${(selectedPaymentReceipt.partyName || 'Party').trim()}.pdf`;
                  shareElementAsPdfWhatsApp("#payment-receipt-print-area", fname, msg, selectedPaymentReceipt.mobileNumber);
                }}
                className="btn"
                style={{ flex: 1, padding: "0.65rem", background: "#25D366", color: "white", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.4rem" }}
              >
                <Share2 size={16} /> {isGeneratingPdf ? "PDF..." : "WhatsApp"}
              </button>

              <button
                type="button"
                onClick={() => setShowPaymentReceiptModal(false)}
                className="btn btn-outline"
                style={{ padding: "0.65rem 1rem" }}
              >
                બંધ કરો
              </button>
            </div>
            <div className="hide-on-print" style={{ display: "flex", gap: "0.5rem", marginTop: "0.6rem" }}>
              <button
                type="button"
                disabled={!!remotePrintSending}
                onClick={() => sendRemotePrintJob("Office PC", "payment", selectedPaymentReceipt)}
                className="btn btn-outline"
                style={{ flex: 1, padding: "0.5rem", fontSize: "0.82rem", borderColor: "#0284c7", color: "#0284c7", fontWeight: "700", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.35rem" }}
              >
                <Monitor size={15} /> Office PC પર પ્રિન્ટ
              </button>
              <button
                type="button"
                disabled={!!remotePrintSending}
                onClick={() => sendRemotePrintJob("Ripal's PC", "payment", selectedPaymentReceipt)}
                className="btn btn-outline"
                style={{ flex: 1, padding: "0.5rem", fontSize: "0.82rem", borderColor: "#7c3aed", color: "#7c3aed", fontWeight: "700", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.35rem" }}
              >
                <Monitor size={15} /> Ripal's PC પર પ્રિન્ટ
              </button>
            </div>
            {remotePrintToast && (
              <div className="hide-on-print" style={{ marginTop: "0.5rem", padding: "0.45rem 0.75rem", background: "#dcfce7", color: "#166534", borderRadius: "6px", fontSize: "0.85rem", fontWeight: "700", textAlign: "center" }}>
                {remotePrintToast}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PRINT STATION CONFIGURATION MODAL */}
      {showPrintStationModal && (
        <div className="modal-overlay">
          <div className="glass-panel animate-fade-in hide-on-print" style={{ padding: "1.5rem", maxWidth: "460px", width: "92%", backgroundColor: "#fff" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h2 style={{ color: "var(--primary)", margin: 0, fontSize: "1.2rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Monitor size={20} /> Print Station (Auto-Print Receiver)
              </h2>
              <button type="button" onClick={() => setShowPrintStationModal(false)} className="btn btn-outline" style={{ padding: "0.4rem" }}><X size={18} /></button>
            </div>

            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1rem", lineHeight: "1.5" }}>
              જે કમ્પ્યુટર (Office PC અથવા Ripal's PC) સાથે પ્રિન્ટર જોડાયેલું હોય, તે કમ્પ્યુટરમાં આ વિકલ્પ <strong>ON</strong> રાખો — એટલે મોબાઈલમાંથી પ્રિન્ટ મોકલતા જ અહીં આપોઆપ પ્રિન્ટ આવી જશે.
            </p>

            <div style={{ marginBottom: "1rem" }}>
              <label className="form-label" style={{ fontWeight: "700" }}>આ કમ્પ્યુટર કયું છે? (Device Name):</label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.6rem" }}>
                {["Office PC", "Ripal's PC"].map(dev => (
                  <button
                    key={dev}
                    type="button"
                    onClick={() => togglePrintStation(printStationActive, dev)}
                    className="btn"
                    style={{
                      padding: "0.65rem",
                      fontWeight: "800",
                      border: printStationDevice === dev ? "2px solid var(--primary)" : "1.5px solid #cbd5e1",
                      background: printStationDevice === dev ? "rgba(46, 125, 50, 0.1)" : "#fff",
                      color: printStationDevice === dev ? "var(--primary)" : "#64748b"
                    }}
                  >
                    🖥️ {dev}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ padding: "1rem", borderRadius: "10px", background: printStationActive ? "#f0fdf4" : "#f8fafc", border: `1.5px solid ${printStationActive ? "#16a34a" : "#cbd5e1"}`, marginBottom: "1rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontWeight: "800", color: printStationActive ? "#166534" : "#334155" }}>
                  {printStationActive ? `🟢 Auto-Print ચાલુ છે (${printStationDevice})` : "⚪ Auto-Print બંધ છે"}
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                  {printStationActive ? "દર ૩.૫ સેકન્ડે નવી પ્રિન્ટ ચેક કરી રહ્યું છે..." : "મોબાઈલ પ્રિન્ટ મેળવવા માટે ચાલુ કરો"}
                </div>
              </div>
              <button
                type="button"
                onClick={() => togglePrintStation(!printStationActive, printStationDevice)}
                className={`btn ${printStationActive ? "btn-outline" : "btn-primary"}`}
                style={{ padding: "0.45rem 0.9rem", fontWeight: "700", borderColor: printStationActive ? "#dc2626" : "", color: printStationActive ? "#dc2626" : "" }}
              >
                {printStationActive ? "બંધ કરો" : "ચાલુ કરો"}
              </button>
            </div>

            {lastPrintedJobInfo && (
              <div style={{ padding: "0.65rem", background: "#eff6ff", borderRadius: "8px", fontSize: "0.8rem", color: "#1e40af", marginBottom: "1rem" }}>
                <strong>છેલ્લી પ્રિન્ટ:</strong> {lastPrintedJobInfo.partyName || 'Bill'} (#{lastPrintedJobInfo.voucherId}) • {lastPrintedJobInfo.time}
              </div>
            )}

            <div style={{ background: "#fffbeb", border: "1px solid #fde68a", padding: "0.75rem", borderRadius: "8px", fontSize: "0.78rem", color: "#92400e", lineHeight: "1.45" }}>
              <strong>💡 ઝીરો-ક્લિક સીધી પ્રિન્ટ માટે ટિપ:</strong><br/>
              જો કમ્પ્યુટર પર પ્રિન્ટ બોક્સ ખોલ્યા વગર સીધું જ પ્રિન્ટરમાંથી બિલ નીકળે એવું કરવું હોય, તો ડેસ્કટોપ પર Chrome ના શોર્ટકટમાં Target ની પાછળ <code>--kiosk-printing</code> ઉમેરીને ઓપન કરવું.
            </div>
          </div>
        </div>
      )}

      {/* EXPORT MODAL */}
      {showExportModal && (
        <div className="modal-overlay">
          <div className="glass-panel animate-fade-in hide-on-print" style={{ padding: "1.5rem", maxWidth: "400px", width: "90%" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1rem" }}>
              <h2 style={{ color: "var(--primary)" }}>Tally XML ડાઉનલોડ</h2>
              <button onClick={() => setShowExportModal(false)} className="btn btn-outline" style={{ padding: "0.5rem" }}><X size={18} /></button>
            </div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "1.5rem" }}>
              <div className="form-group">
                <label className="form-label">શરૂઆતની તારીખ (Start Date)</label>
                <input type="date" value={exportStartDate} onChange={e => setExportStartDate(e.target.value)} className="form-input" />
              </div>
              <div className="form-group">
                <label className="form-label">અંતિમ તારીખ (End Date)</label>
                <input type="date" value={exportEndDate} onChange={e => setExportEndDate(e.target.value)} className="form-input" />
              </div>
            </div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <button
                type="button"
                onClick={() => { handleExportTallyXML('ALL'); setShowExportModal(false); }}
                className="btn btn-primary"
                style={{ width: "100%", backgroundColor: "var(--primary)", padding: "0.75rem", fontWeight: "800", fontSize: "0.98rem" }}
              >
                📥 APMC + Direct બંને (એકસાથે XML)
              </button>
              <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center" }}>
                <button type="button" onClick={() => { handleExportTallyXML('APMC'); setShowExportModal(false); }} className="btn btn-outline" style={{ flex: 1, fontSize: "0.85rem" }}>ફક્ત APMC XML</button>
                <button type="button" onClick={() => { handleExportTallyXML('Direct'); setShowExportModal(false); }} className="btn btn-outline" style={{ flex: 1, fontSize: "0.85rem" }}>ફક્ત Direct XML</button>
              </div>
            </div>
          </div>
        </div>
      )}

      </div>
      </div>
    </main>
  );
}
