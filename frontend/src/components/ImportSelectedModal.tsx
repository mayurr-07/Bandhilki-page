import { useState } from "react";
import { read, utils } from "xlsx";
import { Upload, Link as LinkIcon, CheckCircle2, AlertTriangle, ArrowRight } from "lucide-react";
import { PremiumModal, PremiumButton } from "./BandhilkiUI";
import { apiFetch } from "../services/api";

interface ImportSelectedModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type Tab = "upload" | "google-sheet";
type Step = "input" | "preview" | "importing" | "success";

interface PreviewRow {
  name: string;
  email: string;
  mobile: string;
  action: "create" | "upgrade" | "skip" | "protected" | "invalid";
  error: string;
  [key: string]: any;
}

interface Summary {
  newCount: number;
  upgradeCount: number;
  skipCount: number;
  protectedCount: number;
  invalidCount: number;
  totalRows: number;
}

const MAX_ROWS = 2000;

export function ImportSelectedModal({ isOpen, onClose, onSuccess }: ImportSelectedModalProps) {
  const [tab, setTab] = useState<Tab>("upload");
  const [step, setStep] = useState<Step>("input");
  const [googleUrl, setGoogleUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [previewData, setPreviewData] = useState<PreviewRow[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);

  const handleClose = () => {
    if (step === "importing") return;
    setTab("upload");
    setStep("input");
    setGoogleUrl("");
    setError(null);
    setPreviewData([]);
    setSummary(null);
    onClose();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setError(null);
    setIsLoading(true);

    try {
      const data = await selectedFile.arrayBuffer();
      const workbook = read(data);
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = utils.sheet_to_json(firstSheet, { defval: "" }) as any[];

      if (rows.length > MAX_ROWS) {
        throw new Error(`Too many rows. Maximum supported import is ${MAX_ROWS} attendees.`);
      }

      const formattedRows = rows.map(r => {
        const rowData: any = {};
        for (const [key, value] of Object.entries(r)) {
          const lowerKey = key.toLowerCase();
          if (lowerKey.includes("name")) rowData.name = String(value).trim();
          else if (lowerKey.includes("mobile") || lowerKey.includes("phone")) rowData.mobile = String(value).trim();
          else if (lowerKey.includes("email")) rowData.email = String(value).trim();
          else if (lowerKey.includes("city")) rowData.city = String(value).trim();
          else if (lowerKey.includes("age")) rowData.age = value;
          else if (lowerKey.includes("state")) rowData.state = String(value).trim();
          else if (lowerKey.includes("pincode") || lowerKey.includes("pin")) rowData.pincode = String(value).trim();
          else if (lowerKey.includes("gender")) rowData.gender = String(value).trim();
          else if (lowerKey.includes("time") || lowerKey.includes("preference")) rowData.timePreference = String(value).trim();
          else if (lowerKey.includes("size") || lowerKey.includes("t-shirt") || lowerKey.includes("tshirt")) rowData.tshirtSize = String(value).trim();
          else if (lowerKey.includes("organization") || lowerKey.includes("organisation") || lowerKey.includes("college")) rowData.organization = String(value).trim();
          else rowData[key] = value;
        }
        return rowData;
      });

      const res = await apiFetch("/api/users/import-preview", {
        method: "POST",
        body: JSON.stringify({ rows: formattedRows })
      });

      if (!res.success) throw new Error(res.message);

      setPreviewData((res.data as any).preview);
      setSummary((res.data as any).summary);
      setStep("preview");

    } catch (err: any) {
      setError(err.message || "Failed to parse file.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSheetSubmit = async () => {
    if (!googleUrl) {
      setError("Please enter a Google Sheet URL.");
      return;
    }
    setError(null);
    setIsLoading(true);

    try {
      const fetchRes = await apiFetch("/api/users/fetch-google-sheet", {
        method: "POST",
        body: JSON.stringify({ url: googleUrl })
      });

      if (!fetchRes.success) {
        throw new Error(fetchRes.message || "Unable to access sheet. Ensure 'Anyone with link can view' is enabled.");
      }

      const rows = fetchRes.data as any[];
      if (rows.length > MAX_ROWS) {
        throw new Error(`Too many rows. Maximum supported import is ${MAX_ROWS} attendees.`);
      }

      // Map headers nicely as done in file upload
      const formattedRows = rows.map((r: any) => {
        const rowData: any = {};
        for (const [key, value] of Object.entries(r)) {
          const lowerKey = key.toLowerCase();
          if (lowerKey.includes("name")) rowData.name = String(value).trim();
          else if (lowerKey.includes("mobile") || lowerKey.includes("phone")) rowData.mobile = String(value).trim();
          else if (lowerKey.includes("email")) rowData.email = String(value).trim();
          else if (lowerKey.includes("city")) rowData.city = String(value).trim();
          else if (lowerKey.includes("age")) rowData.age = value;
          else if (lowerKey.includes("state")) rowData.state = String(value).trim();
          else if (lowerKey.includes("pincode") || lowerKey.includes("pin")) rowData.pincode = String(value).trim();
          else if (lowerKey.includes("gender")) rowData.gender = String(value).trim();
          else if (lowerKey.includes("time") || lowerKey.includes("preference")) rowData.timePreference = String(value).trim();
          else if (lowerKey.includes("size") || lowerKey.includes("t-shirt") || lowerKey.includes("tshirt")) rowData.tshirtSize = String(value).trim();
          else if (lowerKey.includes("organization") || lowerKey.includes("organisation") || lowerKey.includes("college")) rowData.organization = String(value).trim();
          else rowData[key] = value;
        }
        return rowData;
      });

      const res = await apiFetch("/api/users/import-preview", {
        method: "POST",
        body: JSON.stringify({ rows: formattedRows })
      });

      if (!res.success) throw new Error(res.message);

      setPreviewData((res.data as any).preview);
      setSummary((res.data as any).summary);
      setStep("preview");

    } catch (err: any) {
      setError(err.message || "Failed to fetch Google Sheet.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleImport = async () => {
    setIsLoading(true);
    setStep("importing");
    setError(null);

    try {
      const res = await apiFetch("/api/users/import-selected", {
        method: "POST",
        body: JSON.stringify({ 
          preview: previewData,
          source: tab === "google-sheet" ? "google_sheet" : "excel_csv"
        })
      });

      if (!res.success) {
        throw new Error(res.message);
      }

      setStep("success");
      onSuccess();

    } catch (err: any) {
      setError(err.message || "Import failed. Please try again.");
      setStep("preview");
    } finally {
      setIsLoading(false);
    }
  };

  const badgeColors = {
    create: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    upgrade: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    skip: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
    protected: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    invalid: "bg-rose-500/10 text-rose-400 border-rose-500/20"
  };

  return (
    <PremiumModal isOpen={isOpen} onClose={handleClose} title={step === "preview" ? "Review Import Data" : "Import Selected Users"}>
      <div className="flex flex-col gap-6">
        
        {step === "input" && (
          <div className="flex flex-col gap-6">
            <div className="flex bg-white/5 p-1 rounded-2xl">
              <button
                className={`flex-1 py-2 text-sm rounded-xl font-medium transition-colors ${tab === 'upload' ? 'bg-white/10 text-white' : 'text-zinc-400 hover:text-white'}`}
                onClick={() => setTab("upload")}
              >
                Upload Excel / CSV
              </button>
              <button
                className={`flex-1 py-2 text-sm rounded-xl font-medium transition-colors ${tab === 'google-sheet' ? 'bg-white/10 text-white' : 'text-zinc-400 hover:text-white'}`}
                onClick={() => setTab("google-sheet")}
              >
                Google Sheet Link
              </button>
            </div>

            {error && (
              <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-400 text-sm whitespace-pre-wrap">
                <AlertTriangle className="w-5 h-5 inline mr-2 mb-1" />
                {error}
              </div>
            )}

            {tab === "upload" ? (
              <label className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-white/10 rounded-[32px] bg-white/[0.02] hover:bg-white/[0.04] transition-colors cursor-pointer group">
                <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Upload className="w-8 h-8 text-white/60 group-hover:text-white" />
                </div>
                <p className="text-white font-medium mb-2">{isLoading ? "Processing..." : "Click or drag file to upload"}</p>
                <p className="text-zinc-500 text-sm">Supports .xlsx, .xls, .csv</p>
                <input type="file" className="hidden" accept=".xlsx, .xls, .csv" onChange={handleFileUpload} disabled={isLoading} />
              </label>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-zinc-400">Public Google Sheet Link</label>
                  <div className="relative">
                    <LinkIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                    <input
                      type="url"
                      placeholder="https://docs.google.com/spreadsheets/d/..."
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-4 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-white/20"
                      value={googleUrl}
                      onChange={(e) => setGoogleUrl(e.target.value)}
                      disabled={isLoading}
                    />
                  </div>
                </div>
                <PremiumButton onClick={handleGoogleSheetSubmit} disabled={isLoading || !googleUrl} className="w-full justify-center">
                  {isLoading ? "Fetching Sheet..." : "Preview Import"}
                </PremiumButton>
              </div>
            )}
          </div>
        )}

        {step === "preview" && summary && (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="p-4 bg-white/5 rounded-2xl border border-white/10 flex flex-col gap-1 items-center">
                <span className="text-2xl font-semibold text-emerald-400">{summary.newCount}</span>
                <span className="text-xs text-zinc-400 uppercase tracking-wider">Create</span>
              </div>
              <div className="p-4 bg-white/5 rounded-2xl border border-white/10 flex flex-col gap-1 items-center">
                <span className="text-2xl font-semibold text-blue-400">{summary.upgradeCount}</span>
                <span className="text-xs text-zinc-400 uppercase tracking-wider">Upgrade</span>
              </div>
              <div className="p-4 bg-white/5 rounded-2xl border border-white/10 flex flex-col gap-1 items-center">
                <span className="text-2xl font-semibold text-zinc-400">{summary.skipCount}</span>
                <span className="text-xs text-zinc-400 uppercase tracking-wider">Skip</span>
              </div>
              <div className="p-4 bg-white/5 rounded-2xl border border-white/10 flex flex-col gap-1 items-center">
                <span className="text-2xl font-semibold text-purple-400">{summary.protectedCount}</span>
                <span className="text-xs text-zinc-400 uppercase tracking-wider">Protected</span>
              </div>
              <div className="p-4 bg-rose-500/10 rounded-2xl border border-rose-500/20 flex flex-col gap-1 items-center">
                <span className="text-2xl font-semibold text-rose-400">{summary.invalidCount}</span>
                <span className="text-xs text-rose-400/80 uppercase tracking-wider">Invalid</span>
              </div>
            </div>

            {error && (
              <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-400 text-sm whitespace-pre-wrap">
                <AlertTriangle className="w-5 h-5 inline mr-2 mb-1" />
                {error}
              </div>
            )}

            <div className="rounded-3xl border border-white/10 overflow-hidden bg-white/[0.02]">
              <div className="max-h-[300px] overflow-y-auto custom-scrollbar">
                <table className="w-full text-left text-sm text-zinc-300">
                  <thead className="sticky top-0 bg-[#0a0a0a] text-zinc-500 border-b border-white/10 text-xs uppercase tracking-wider z-10">
                    <tr>
                      <th className="px-6 py-4 font-medium">Name</th>
                      <th className="px-6 py-4 font-medium">Mobile</th>
                      <th className="px-6 py-4 font-medium">Email</th>
                      <th className="px-6 py-4 font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {previewData.slice(0, 50).map((row, i) => (
                      <tr key={i} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-6 py-4">{row.name || <span className="text-rose-400/50">Missing</span>}</td>
                        <td className="px-6 py-4 font-mono text-xs">{row.mobile || <span className="text-rose-400/50">Missing</span>}</td>
                        <td className="px-6 py-4">{row.email || <span className="text-rose-400/50">Missing</span>}</td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-1">
                            <span className={`inline-flex w-fit items-center px-2.5 py-0.5 rounded-full text-[10px] font-medium border uppercase tracking-wider ${badgeColors[row.action]}`}>
                              {row.action}
                            </span>
                            {row.error && <span className="text-[10px] text-rose-400">{row.error}</span>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {previewData.length > 50 && (
                <div className="p-3 text-center text-xs text-zinc-500 border-t border-white/5 bg-[#0a0a0a]">
                  Showing first 50 of {previewData.length} rows
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
              <button 
                onClick={() => setStep("input")}
                className="px-6 py-3 text-sm font-medium text-zinc-400 hover:text-white transition-colors"
                disabled={isLoading}
              >
                Back
              </button>
              <PremiumButton 
                onClick={handleImport}
                disabled={isLoading || summary.invalidCount === summary.totalRows}
              >
                {isLoading ? "Importing..." : `Import ${summary.totalRows - summary.invalidCount} Attendees`}
                <ArrowRight className="w-4 h-4 ml-2" />
              </PremiumButton>
            </div>
          </div>
        )}

        {step === "importing" && (
          <div className="flex flex-col items-center justify-center py-12 gap-6">
            <div className="w-16 h-16 border-4 border-white/10 border-t-white/80 rounded-full animate-spin" />
            <div className="flex flex-col items-center gap-2">
              <h3 className="text-xl font-medium text-white">Importing Attendees</h3>
              <p className="text-zinc-500">Please do not close this window...</p>
            </div>
          </div>
        )}

        {step === "success" && (
          <div className="flex flex-col items-center justify-center py-8 gap-6 text-center">
            <div className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center mb-2 animate-in zoom-in duration-300">
              <CheckCircle2 className="w-10 h-10 text-emerald-400" />
            </div>
            <div className="flex flex-col gap-2">
              <h3 className="text-2xl font-medium text-white">Import Successful</h3>
              <p className="text-zinc-400 max-w-sm mx-auto">
                {summary && (summary.totalRows - summary.invalidCount)} attendees have been successfully imported into the system.
              </p>
            </div>
            <div className="flex gap-4 mt-4 w-full">
              <PremiumButton onClick={handleClose} className="flex-1 justify-center">
                Done
              </PremiumButton>
            </div>
          </div>
        )}

      </div>
    </PremiumModal>
  );
}
