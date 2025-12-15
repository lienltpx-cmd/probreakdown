
export type ProcessTier = 'Quick' | 'Standard' | 'Deep-dive';

export type KPIType = 'Outcome' | 'Output' | 'Process';
export type KPILevel = 'Process' | 'Phase';

export interface KPI {
  metric: string;
  target: string;
  type: KPIType;
  level: KPILevel;
  phaseRef?: string; // Tên Phase liên quan nếu là Output/Process KPI
}

export interface Governance {
  owner: string; // Product Owner / Process Owner
  reviewCycle: string; // VD: Quarterly, Monthly
  version: string; // VD: 1.0, 2.0
  lastUpdated: string;
}

export interface StreamLink {
  processName: string;
  description: string;
}

export interface RACI {
  responsible: string; // Người thực thi (R)
  accountable: string; // Người chịu trách nhiệm giải trình (A) - thường là 1 người
  consulted?: string[]; // Người tham vấn (C)
  informed?: string[]; // Người được thông báo (I)
}

export interface WorkUnit {
  id: string;
  wbsId: string; // Mã công việc phân cấp (VD: 1.1.2)
  action: string; 
  output: string; 
  template?: string; // New: Tên Template/File mẫu (VD: UAT_Signoff_Template.docx)
  role: string; // Giữ lại để hiển thị nhanh (tương đương Responsible)
  raci?: RACI; // New: Ma trận trách nhiệm chi tiết
  estimatedDuration: string; 
  sla?: string; // New: Cam kết mức độ dịch vụ (VD: Phản hồi trong 2h)
  tools?: string[]; 
  substeps?: string[]; 
  priority?: 'High' | 'Medium' | 'Low';
  dependencies?: string[]; // Các mã WBS ID cần hoàn thành trước
  risk?: string; // New: Rủi ro tiềm ẩn
  mitigation?: string; // New: Kế hoạch giảm thiểu/Fallback plan
}

export interface Task {
  id: string;
  wbsId: string; 
  title: string;
  description?: string;
  workUnits: WorkUnit[];
}

export interface Phase {
  id: string;
  wbsId: string;
  title: string;
  tasks: Task[];
  qualityGate?: string[]; // Definition of Done
  frameworks?: string[]; // Các mô hình/framework áp dụng (VD: SWOT, PESTLE, AIDA)
}

export interface CommunicationChannel {
  channel: string;
  frequency: string;
  purpose: string;
  owner: string;
}

export interface ProcessWBS {
  title: string;
  description: string;
  tier: ProcessTier;
  governance?: Governance;
  upstream?: StreamLink[]; // Quy trình đầu vào
  downstream?: StreamLink[]; // Quy trình đầu ra
  phases: Phase[];
  communicationPlan?: CommunicationChannel[];
  kpiMatrix?: KPI[]; // Ma trận KPI tổng hợp
  retroQuestions?: string[]; // New: Các câu hỏi gợi ý cho buổi Retro cải tiến quy trình
}

export type ViewMode = 'input' | 'processing' | 'result';
