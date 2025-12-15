import { GoogleGenAI, Schema, Type } from "@google/genai";

// Define Types inline to avoid importing from frontend code if possible, 
// or ensure shared types are in a shared location. 
// For Vercel functions, it's often safer to keep them self-contained or import from a shared lib 
// that doesn't depend on browser-specific code.
// Here I will duplicate the simple types or import if I'm sure 'types.ts' is safe.
// Let's check 'types.ts' content first? 
// Actually, I'll just redefine the schema and types here to be safe and self-contained for the serverless function,
// as requested in the "standard architecture" to avoid "importing server SDK into client" issues, 
// and conversely, avoiding importing client-heavy code into server (though types are usually fine).

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const wbsSchema: Schema = {
    type: Type.OBJECT,
    properties: {
        title: { type: Type.STRING, description: "Tên chuẩn hóa của quy trình" },
        description: { type: Type.STRING, description: "Tóm tắt ngắn gọn về quy trình và phạm vi (Scope)" },
        tier: { type: Type.STRING, enum: ["Quick", "Standard", "Deep-dive"] },
        governance: {
            type: Type.OBJECT,
            description: "Thông tin quản trị quy trình",
            properties: {
                owner: { type: Type.STRING, description: "Process Owner / Chịu trách nhiệm chính" },
                reviewCycle: { type: Type.STRING, description: "Chu kỳ rà soát (VD: Hàng quý)" },
                version: { type: Type.STRING, description: "Phiên bản quy trình (VD: 1.0)" },
                lastUpdated: { type: Type.STRING, description: "Ngày cập nhật gần nhất" }
            },
            required: ["owner", "reviewCycle", "version"]
        },
        upstream: {
            type: Type.ARRAY,
            description: "Các quy trình đầu vào (Input/Dependencies) từ các team khác",
            items: {
                type: Type.OBJECT,
                properties: {
                    processName: { type: Type.STRING },
                    description: { type: Type.STRING, description: "Dữ liệu/Output gì cần từ quy trình này?" }
                }
            }
        },
        downstream: {
            type: Type.ARRAY,
            description: "Các quy trình đầu ra (Output/Impact) ảnh hưởng đến team khác",
            items: {
                type: Type.OBJECT,
                properties: {
                    processName: { type: Type.STRING },
                    description: { type: Type.STRING, description: "Cung cấp gì cho quy trình này?" }
                }
            }
        },
        kpiMatrix: {
            type: Type.ARRAY,
            description: "Ma trận KPI toàn hệ thống. Quy tắc: Process Level = Outcome; Phase Level = Output/Process. QUAN TRỌNG: Nếu level='Phase', bắt buộc phải điền 'phaseRef' khớp chính xác với 'title' của Phase tương ứng.",
            items: {
                type: Type.OBJECT,
                properties: {
                    metric: { type: Type.STRING },
                    target: { type: Type.STRING },
                    type: { type: Type.STRING, enum: ["Outcome", "Output", "Process"] },
                    level: { type: Type.STRING, enum: ["Process", "Phase"] },
                    phaseRef: { type: Type.STRING, description: "Tên chính xác (Exact Match) của Phase trong danh sách phases mà KPI này đo lường." }
                },
                required: ["metric", "target", "type", "level"]
            }
        },
        communicationPlan: {
            type: Type.ARRAY,
            description: "Kế hoạch giao tiếp, báo cáo và họp hành (Rhythm of Business)",
            items: {
                type: Type.OBJECT,
                properties: {
                    channel: { type: Type.STRING },
                    frequency: { type: Type.STRING },
                    purpose: { type: Type.STRING },
                    owner: { type: Type.STRING }
                }
            }
        },
        retroQuestions: {
            type: Type.ARRAY,
            description: "5 câu hỏi quan trọng để dùng trong buổi Retrospective nhằm cải tiến quy trình này liên tục.",
            items: { type: Type.STRING }
        },
        phases: {
            type: Type.ARRAY,
            description: "Các giai đoạn chính.",
            items: {
                type: Type.OBJECT,
                properties: {
                    id: { type: Type.STRING },
                    wbsId: { type: Type.STRING },
                    title: { type: Type.STRING },
                    frameworks: {
                        type: Type.ARRAY,
                        description: "Các framework quản trị/phân tích áp dụng cho giai đoạn này (VD: SWOT trong Phase nghiên cứu).",
                        items: { type: Type.STRING }
                    },
                    qualityGate: {
                        type: Type.ARRAY,
                        description: "Definition of Done (DoD) - Tiêu chí nghiệm thu giai đoạn.",
                        items: { type: Type.STRING }
                    },
                    tasks: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                id: { type: Type.STRING },
                                wbsId: { type: Type.STRING },
                                title: { type: Type.STRING },
                                description: { type: Type.STRING },
                                workUnits: {
                                    type: Type.ARRAY,
                                    items: {
                                        type: Type.OBJECT,
                                        properties: {
                                            id: { type: Type.STRING },
                                            wbsId: { type: Type.STRING },
                                            action: { type: Type.STRING },
                                            output: { type: Type.STRING },
                                            template: { type: Type.STRING, description: "Tên file mẫu hoặc tài liệu cần dùng (VD: UAT_Template.xlsx)" },
                                            role: { type: Type.STRING, description: "Người thực hiện chính (Responsible)" },
                                            raci: {
                                                type: Type.OBJECT,
                                                description: "Ma trận trách nhiệm",
                                                properties: {
                                                    responsible: { type: Type.STRING, description: "Người làm (R)" },
                                                    accountable: { type: Type.STRING, description: "Người chịu trách nhiệm cuối cùng (A - Duy nhất)" },
                                                    consulted: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Người tham vấn (C)" },
                                                    informed: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Người được báo cáo (I)" }
                                                },
                                                required: ["responsible", "accountable"]
                                            },
                                            estimatedDuration: { type: Type.STRING },
                                            sla: { type: Type.STRING, description: "Cam kết thời gian (SLA) hoặc hạn chót cụ thể cho bước này." },
                                            priority: { type: Type.STRING, enum: ["High", "Medium", "Low"] },
                                            tools: { type: Type.ARRAY, items: { type: Type.STRING } },
                                            substeps: { type: Type.ARRAY, items: { type: Type.STRING } },
                                            dependencies: { type: Type.ARRAY, items: { type: Type.STRING } },
                                            risk: { type: Type.STRING, description: "Rủi ro lớn nhất có thể xảy ra ở bước này." },
                                            mitigation: { type: Type.STRING, description: "Phương án dự phòng (Fallback plan) hoặc cách xử lý rủi ro." }
                                        },
                                        required: ["action", "output", "role"]
                                    }
                                }
                            },
                            required: ["title", "workUnits"]
                        }
                    }
                },
                required: ["title", "tasks"]
            }
        }
    },
    required: ["title", "description", "tier", "phases", "governance"]
};


export default async function handler(req: any, res: any) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const { prompt, tier } = req.body;

        if (!prompt) {
            return res.status(400).json({ error: 'Prompt is required' });
        }

        let tierInstruction = "";
        if (tier === 'Quick') {
            tierInstruction = "Generate a QUICK, concise breakdown. Focus on major steps only, minimal sub-steps. Speed is priority.";
        } else if (tier === 'Deep-dive') {
            tierInstruction = "Generate a DEEP-DIVE, highly detailed breakdown. Include strict Quality Gates, detailed Risks, comprehensive KPIs, and full RACI matrix. Cover all edge cases.";
        } else {
            tierInstruction = "Generate a STANDARD, balanced breakdown.";
        }

        const response = await genAI.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `
        Role: Senior Program Manager & Process Architect.
        Task: Create a comprehensive Work Breakdown Structure (WBS) for the following request: "${prompt}".
        Tier: ${tierInstruction}

        Requirements:
        1. Structure: Follow strictly the JSON schema provided.
        2. WBS Codes: Use hierarchical numbering (1.0, 1.1, 1.1.1).
        3. Atomic Work Units: Every work unit must be actionable and assignable to a single role.
        4. Governance: Define a clear Owner, Version, and Review Cycle.
        5. Flow: Identify 1-2 Upstream processes (Inputs) and 1-2 Downstream processes (Outputs) to place this process in a larger ecosystem.
        6. KPI Matrix:
           - Define at least 3-5 KPIs.
           - Mix of 'Outcome' (Result), 'Output' (Deliverable), and 'Process' (Efficiency).
           - CRITICAL: For KPIs with level='Phase', you MUST set 'phaseRef' to the EXACT title of the Phase it belongs to.
        7. Phases:
           - Each phase must have a 'Quality Gate' (Definition of Done).
           - Suggest a relevant 'Framework' for each phase (e.g., Phase 1: Research -> Framework: SWOT/PESTLE).
        8. Risk & RACI:
           - Identify risks for critical steps.
           - Assign R/A/C/I clearly. Accountable (A) must be one person.
        9. Language: Vietnamese (Tiếng Việt).
      `,
            config: {
                responseMimeType: "application/json",
                responseSchema: wbsSchema,
                temperature: 0.7,
            },
        });

        // Handle response.text whether it's a property (string) or a function
        let jsonString = "";
        if (typeof response.text === 'function') {
            jsonString = response.text();
        } else if (typeof response.text === 'string') {
            jsonString = response.text;
        }

        if (jsonString) {
            const data = JSON.parse(jsonString);
            return res.status(200).json(data);
        }

        throw new Error("No response from AI");

    } catch (error: any) {
        console.error("API Error:", error);
        return res.status(500).json({ error: error.message || 'Internal Server Error' });
    }
}
