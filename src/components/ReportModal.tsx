import React, { useState, useEffect } from 'react';
import { X, Camera, MapPin, Sparkles, AlertTriangle, CheckCircle, Navigation } from 'lucide-react';
import { CreateReportInput, HazardCategory, HazardReport, SeverityLevel } from '../types';
import { classifyHazardDescription, detectDuplicateReport } from '../utils/triage';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitReport: (input: CreateReportInput) => Promise<HazardReport>;
  existingReports: HazardReport[];
  defaultUser?: { name: string; email: string; phone?: string };
}

export const ReportModal: React.FC<ReportModalProps> = ({
  isOpen,
  onClose,
  onSubmitReport,
  existingReports,
  defaultUser = {
    name: 'Mahathir Kusain',
    email: 'kusainmatt@gmail.com',
    phone: '+63 917 555 4921',
  },
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<HazardCategory>('ROAD_HAZARD');
  const [severity, setSeverity] = useState<SeverityLevel>('MEDIUM');
  const [barangay, setBarangay] = useState('Barangay Balite (Montalban)');
  const [streetOrLandmark, setStreetOrLandmark] = useState('J.P. Rizal Avenue near Montalban Town Center');
  const [contactNumber, setContactNumber] = useState(defaultUser.phone || '+63 917 555 4921');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: 14.7176,
    lng: 121.1444,
  });
  const [mediaUrl, setMediaUrl] = useState<string>(
    '/src/assets/images/hazard_pothole_road_1794389964775.jpg'
  );
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedTicket, setSubmittedTicket] = useState<HazardReport | null>(null);

  // Real-time AI classification feedback
  const [aiClassification, setAiClassification] = useState<{
    category: HazardCategory;
    confidence: number;
    department: string;
    severity: SeverityLevel;
  } | null>(null);

  // Real-time duplicate warning
  const [duplicateWarning, setDuplicateWarning] = useState<{
    isDuplicate: boolean;
    match?: HazardReport;
    distanceMeters: number;
    reason: string;
  } | null>(null);

  // Trigger classification when description changes
  useEffect(() => {
    if (description.trim().length > 6 || title.trim().length > 4) {
      const combined = `${title} ${description}`;
      const result = classifyHazardDescription(combined);
      setAiClassification({
        category: result.category,
        confidence: result.confidence,
        department: result.suggestedDepartment,
        severity: result.suggestedSeverity,
      });

      // Also check duplicates
      const dupCheck = detectDuplicateReport(
        {
          title,
          description,
          category: result.category,
          lat: coords.lat,
          lng: coords.lng,
        },
        existingReports
      );

      if (dupCheck.isDuplicate) {
        setDuplicateWarning(dupCheck);
      } else {
        setDuplicateWarning(null);
      }
    } else {
      setAiClassification(null);
      setDuplicateWarning(null);
    }
  }, [title, description, coords, existingReports]);

  // Handle GPS detection
  const handleGetDeviceLocation = () => {
    setIsGettingLocation(true);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCoords({
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
          });
          setStreetOrLandmark((prev) => prev || 'Current GPS coordinates tagged in Montalban');
          setIsGettingLocation(false);
        },
        () => {
          // Fallback simulation near Rodriguez Municipal Hall / Montalban
          setCoords({ lat: 14.7176, lng: 121.1444 });
          setStreetOrLandmark('J.P. Rizal Ave near Montalban Town Center');
          setIsGettingLocation(false);
        },
        { timeout: 5000 }
      );
    } else {
      setCoords({ lat: 14.7176, lng: 121.1444 });
      setIsGettingLocation(false);
    }
  };

  const handleApplyAISuggestion = () => {
    if (aiClassification) {
      setCategory(aiClassification.category);
      setSeverity(aiClassification.severity);
    }
  };

  useEffect(() => {
    if (defaultUser.phone) {
      setContactNumber(defaultUser.phone);
    }
  }, [defaultUser.phone]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || isSubmitting) return;

    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const created = await onSubmitReport({
        fullName: defaultUser.name,
        email: defaultUser.email,
        contactNumber: contactNumber.trim() || defaultUser.phone || '',
        hazardType: category,
        title: title.trim(),
        description: description.trim(),
        location: streetOrLandmark.trim() || 'Near Montalban Town Center',
        image: mediaUrl,
        status: 'Pending',
        severity,
        barangay,
        lat: coords.lat,
        lng: coords.lng,
        aiConfidence: aiClassification?.confidence,
      });
      setSubmittedTicket(created);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to save hazard report to the database.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetAndClose = () => {
    setTitle('');
    setDescription('');
    setStreetOrLandmark('J.P. Rizal Avenue near Montalban Town Center');
    setSubmitError(null);
    setSubmittedTicket(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[2500] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#172B3A]/60 backdrop-blur-xs">
      <div className="relative w-full sm:max-w-xl bg-[#FFFFFF] rounded-t-3xl sm:rounded-2xl shadow-2xl border-t sm:border border-[#D7E0E8] overflow-hidden max-h-[92dvh] sm:max-h-[90vh] flex flex-col animate-sheet-up pb-safe">
        {/* Mobile Drag Handle */}
        <div className="sm:hidden bg-[#163A5F] pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-white/30" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#D7E0E8] bg-[#163A5F] text-white shrink-0">
          <div className="min-w-0 pr-2">
            <h2 className="text-[20px] leading-[28px] font-bold text-white truncate">
              {submittedTicket ? 'Report Submitted Successfully' : 'iUlat Montalban: Report a Hazard'}
            </h2>
            <p className="text-[13px] leading-[18px] font-normal text-slate-200 line-clamp-1">
              {submittedTicket
                ? 'Your report is now trackable in real-time by Montalban staff'
                : 'Direct submission to Montalban Operations Center & dispatch'}
            </p>
          </div>
          <button
            onClick={handleResetAndClose}
            aria-label="Close dialog"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 rounded-xl transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success View */}
        {submittedTicket ? (
          <div className="p-5 sm:p-6 space-y-6 overflow-y-auto">
            <div className="flex flex-col items-center text-center space-y-3 py-3 sm:py-4">
              <div className="w-14 h-14 rounded-full bg-[#21865B]/15 text-[#21865B] flex items-center justify-center shadow-xs">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-[#172B3A]">Official Complaint Logged</h3>
              <p className="text-sm text-[#64748B] max-w-sm">
                Your incident report has been received by the Montalban Municipal Operations Command. You can track status updates via push notifications.
              </p>
              <div className="bg-[#21865B]/10 px-4 py-2.5 rounded-xl border border-[#21865B]/30 flex items-center gap-3">
                <span className="text-xs text-[#21865B] uppercase tracking-wide font-semibold">Tracking Ticket</span>
                <span className="font-mono text-base font-bold text-[#163A5F]">
                  {submittedTicket.ticketNumber}
                </span>
                <span className="font-mono text-xs text-[#64748B]">
                  (ID #{submittedTicket.id})
                </span>
              </div>
            </div>

            <div className="border-t border-[#D7E0E8] pt-4 space-y-2 text-xs text-[#64748B]">
              <div className="flex justify-between gap-2 py-1 border-b border-[#D7E0E8]/60">
                <span className="text-[#64748B] shrink-0">Database Status:</span>
                <span className="font-semibold text-[#D99516] text-right">{submittedTicket.status}</span>
              </div>
              <div className="flex justify-between gap-2 py-1 border-b border-[#D7E0E8]/60">
                <span className="text-[#64748B] shrink-0">Location Tagged:</span>
                <span className="font-medium text-[#172B3A] text-right">{submittedTicket.location.streetOrLandmark}</span>
              </div>
              <div className="flex justify-between gap-2 py-1">
                <span className="text-[#64748B] shrink-0">GPS Coordinates:</span>
                <span className="font-mono text-[#172B3A]">
                  {submittedTicket.location.lat}, {submittedTicket.location.lng}
                </span>
              </div>
            </div>

            <button
              onClick={handleResetAndClose}
              className="w-full min-h-[48px] py-3 bg-[#163A5F] hover:bg-[#102D4B] text-white text-sm font-semibold rounded-xl shadow-xs transition-colors"
            >
              Done & Return to Feed
            </button>
          </div>
        ) : (
          /* Submission Form */
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
            <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              {/* Duplicate Notice Banner if detected */}
              {duplicateWarning && duplicateWarning.isDuplicate && (
                <div className="p-3.5 rounded-xl bg-[#805500]/10 border border-[#805500]/35 text-[#172B3A] text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="w-4 h-4 text-[#805500] shrink-0" />
                    <span>Existing Report Detected in Vicinity</span>
                  </div>
                  <p className="text-[#64748B]">
                    {duplicateWarning.reason} Your submission will be consolidated under ticket{' '}
                    <span className="font-mono font-bold text-[#163A5F]">{duplicateWarning.match?.ticketNumber}</span> to prevent double-dispatch of municipal field crews.
                  </p>
                </div>
              )}

              {/* Title */}
              <div>
                <label htmlFor="hazard-title" className="block text-xs font-semibold text-[#172B3A] mb-1">
                  Incident Title *
                </label>
                <input
                  id="hazard-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Malaking lubak sa tapat ng palengke"
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#0F7375] focus:border-[#0F7375] focus:bg-[#FFFFFF] transition"
                />
              </div>

              {/* Description */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="hazard-desc" className="text-xs font-semibold text-[#172B3A]">
                    Incident Note & Evidence Details *
                  </label>
                  <span className="text-[11px] text-[#64748B]">English or Tagalog</span>
                </div>
                <textarea
                  id="hazard-desc"
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what you see: depth, obstruction, dangling wires, river overflow..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#0F7375] focus:border-[#0F7375] focus:bg-[#FFFFFF] transition"
                />
              </div>

              {/* AI Classification Recommendation Chip */}
              {aiClassification && (
                <div className="p-3 bg-[#0F7375]/10 border border-[#0F7375]/30 rounded-xl flex items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5 text-[#163A5F] font-semibold">
                      <Sparkles className="w-3.5 h-3.5 text-[#0F7375] shrink-0" />
                      <span>AI Triage Suggestion</span>
                      <span className="text-[#0F7375] font-bold text-[10px]">({Math.round(aiClassification.confidence * 100)}%)</span>
                    </div>
                    <p className="text-[#172B3A] text-[11px]">
                      Category: <span className="font-semibold">{aiClassification.category.replace('_', ' ')}</span> ·{' '}
                      <span className="font-semibold">{aiClassification.department}</span>
                    </p>
                  </div>
                  {category !== aiClassification.category && (
                    <button
                      type="button"
                      onClick={handleApplyAISuggestion}
                      className="min-h-[38px] px-3 py-1.5 text-xs bg-[#0F7375] hover:bg-[#0B5A5C] text-white rounded-lg font-semibold whitespace-nowrap transition-colors shrink-0"
                    >
                      Auto-Apply
                    </button>
                  )}
                </div>
              )}

              {/* Category & Severity Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="hazard-category" className="block text-xs font-semibold text-[#172B3A] mb-1">
                    Category
                  </label>
                  <select
                    id="hazard-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as HazardCategory)}
                    className="w-full min-h-[44px] px-3 py-2 text-xs bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#0F7375] focus:bg-[#FFFFFF]"
                  >
                    <option value="ROAD_HAZARD">Road Hazard / Pothole</option>
                    <option value="FLOODING">Flooding / Canal Overflow</option>
                    <option value="ELECTRICAL_HAZARD">Electrical / Leaning Post</option>
                    <option value="STREETLIGHT_DEFECT">Streetlight Defect</option>
                    <option value="WATER_LEAK">Water Main Leak / Rupture</option>
                    <option value="FALLEN_DEBRIS">Fallen Tree / Landslide Debris</option>
                    <option value="OTHER">Other Public Hazard</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="hazard-severity" className="block text-xs font-semibold text-[#172B3A] mb-1">
                    Urgency / Severity
                  </label>
                  <select
                    id="hazard-severity"
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
                    className="w-full min-h-[44px] px-3 py-2 text-xs bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#0F7375] focus:bg-[#FFFFFF]"
                  >
                    <option value="LOW">Low (Non-urgent)</option>
                    <option value="MEDIUM">Medium (Moderate traffic)</option>
                    <option value="HIGH">High (Immediate hazard)</option>
                    <option value="CRITICAL">Critical (Life-threatening)</option>
                  </select>
                </div>
              </div>

              {/* Photo / Evidence Selection */}
              <div>
                <label className="block text-xs font-semibold text-[#172B3A] mb-1.5">
                  Photo or Video Evidence *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2">
                  {[
                    {
                      url: '/src/assets/images/hazard_pothole_road_1794389964775.jpg',
                      label: 'Pothole',
                    },
                    {
                      url: '/src/assets/images/hazard_flooding_street_1794389965164.jpg',
                      label: 'Flooding',
                    },
                    {
                      url: '/src/assets/images/hazard_electric_pole_1794389966584.jpg',
                      label: 'Electric Pole',
                    },
                    {
                      url: '/src/assets/images/hazard_broken_streetlight_1794389966636.jpg',
                      label: 'Streetlight',
                    },
                  ].map((sample) => (
                    <button
                      type="button"
                      key={sample.label}
                      onClick={() => setMediaUrl(sample.url)}
                      className={`relative rounded-xl overflow-hidden border-2 transition-all p-0.5 ${
                        mediaUrl === sample.url
                          ? 'border-[#0F7375] ring-2 ring-[#0F7375]/30'
                          : 'border-[#D7E0E8] hover:border-[#64748B] opacity-85'
                      }`}
                    >
                      <img
                        src={sample.url}
                        alt={sample.label}
                        className="w-full h-16 sm:h-14 object-cover rounded-lg"
                      />
                      <span className="absolute bottom-0 inset-x-0 bg-[#163A5F]/85 text-white text-[10px] font-medium py-0.5 text-center truncate">
                        {sample.label}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 text-[11px] text-[#64748B]">
                  <Camera className="w-3.5 h-3.5 text-[#0F7375] shrink-0" />
                  <span>Selected evidence will be attached to ticket receipt for Montalban crews.</span>
                </div>
              </div>

              {/* Location & GPS */}
              <div className="space-y-2.5 pt-2 border-t border-[#D7E0E8]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#172B3A] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#C62828] shrink-0" />
                    <span>Location & GPS Tag</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleGetDeviceLocation}
                    disabled={isGettingLocation}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#0F7375]/10 flex items-center gap-1 text-xs font-semibold text-[#0F7375] hover:bg-[#0F7375]/20 disabled:opacity-50 transition-colors"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>{isGettingLocation ? 'Detecting GPS...' : 'Use My GPS'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="hazard-barangay" className="block text-[11px] text-[#64748B] mb-1">
                      Barangay in Montalban (Rodriguez)
                    </label>
                    <select
                      id="hazard-barangay"
                      value={barangay}
                      onChange={(e) => setBarangay(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 text-xs bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                    >
                      <option value="Barangay Balite (Montalban)">Barangay Balite (Town Center)</option>
                      <option value="Barangay San Jose (Kasiglahan Village)">Barangay San Jose (Kasiglahan)</option>
                      <option value="Barangay San Rafael (Montalban)">Barangay San Rafael (Wawa)</option>
                      <option value="Barangay Burgos (Montalban)">Barangay Burgos (Rodriguez Hwy)</option>
                      <option value="Barangay Manggahan (Montalban)">Barangay Manggahan</option>
                      <option value="Barangay Rosario (Montalban)">Barangay Rosario</option>
                      <option value="Barangay Geronimo">Barangay Geronimo</option>
                      <option value="Barangay Macabud">Barangay Macabud</option>
                      <option value="Barangay Mascap">Barangay Mascap</option>
                      <option value="Barangay Puray">Barangay Puray</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="hazard-street" className="block text-[11px] text-[#64748B] mb-1">
                      Street / Landmark in Montalban
                    </label>
                    <input
                      id="hazard-street"
                      type="text"
                      required
                      value={streetOrLandmark}
                      onChange={(e) => setStreetOrLandmark(e.target.value)}
                      placeholder="e.g. J.P. Rizal Ave near Town Center"
                      className="w-full min-h-[44px] px-3 py-2 text-xs bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#0F7375]"
                    />
                  </div>
                </div>

                <div className="text-[11px] font-mono text-[#64748B] bg-[#F4F7FA] px-3 py-2 rounded-lg border border-[#D7E0E8] flex flex-wrap items-center justify-between gap-2">
                  <span>Lat: {coords.lat}</span>
                  <span>Lng: {coords.lng}</span>
                  <span className="text-[10px] text-[#21865B] font-sans font-semibold">GPS Locked (Montalban)</span>
                </div>
              </div>

              {/* Reporter Information & Contact Number */}
              <div className="pt-2 border-t border-[#D7E0E8] space-y-2.5">
                <div>
                  <label htmlFor="hazard-contact" className="block text-[11px] font-semibold text-[#172B3A] mb-1">
                    Contact Number
                  </label>
                  <input
                    id="hazard-contact"
                    type="tel"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="+63 917 555 4921"
                    className="w-full min-h-[40px] px-3 py-2 text-xs font-mono bg-[#F4F7FA] border border-[#D7E0E8] text-[#172B3A] rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#0F7375] focus:bg-[#FFFFFF]"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-[#64748B]">
                  <span>Submitting as: <strong className="text-[#172B3A]">{defaultUser.name}</strong></span>
                  <span className="text-[11px] text-[#64748B]">{defaultUser.email}</span>
                </div>
              </div>

              {submitError && (
                <div className="p-3 rounded-xl bg-[#C62828]/10 border border-[#C62828]/30 text-xs font-semibold text-[#C62828]">
                  {submitError}
                </div>
              )}
            </div>

            {/* Sticky Bottom Submit Action */}
            <div className="p-4 sm:px-6 sm:py-4 border-t border-[#D7E0E8] bg-[#FFFFFF] shrink-0">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[48px] py-3 bg-[#163A5F] hover:bg-[#102D4B] disabled:opacity-60 text-white text-[14px] leading-[20px] font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 active:scale-[0.99]"
              >
                <span>{isSubmitting ? 'Saving to Database...' : 'Submit Hazard Report'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
