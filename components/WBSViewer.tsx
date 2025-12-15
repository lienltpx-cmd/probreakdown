
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ProcessWBS, Phase, Task, WorkUnit, KPI } from '../types';
import { WorkUnitCard } from './WorkUnitCard';
import { ChevronDown, ChevronRight, Layers, RefreshCw, Image as ImageIcon, Save, FileText, FileSpreadsheet, Copy, Check, Filter, Flag, Target, MessageSquare, ShieldCheck, ShieldAlert, Users, RotateCw, GitPullRequest, Bookmark, Network, CalendarRange, Edit3, X, BarChart3 } from 'lucide-react';
import html2canvas from 'html2canvas';

interface WBSViewerProps {
  data: ProcessWBS;
  onReset: () => void;
  onSaveToLibrary: (data: ProcessWBS) => void;
  onUpdateData?: (data: ProcessWBS) => void;
}

type TabMode = 'details' | 'overview' | 'flow' | 'raci' | 'risks' | 'retro' | 'gantt';

export const WBSViewer: React.FC<WBSViewerProps> = ({ data, onReset, onSaveToLibrary, onUpdateData }) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const [isSavingImg, setIsSavingImg] = useState(false);
  const [isSaved, setIsSaved] = useState(true);
  const [isCopied, setIsCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<TabMode>('details');
  const [selectedRole, setSelectedRole] = useState<string>('All');
  const [isEditMode, setIsEditMode] = useState(false);

  useEffect(() => {
    if (isSaved) {
        const timer = setTimeout(() => setIsSaved(false), 2000);
        return () => clearTimeout(timer);
    }
  }, [isSaved]);

  const allRoles = useMemo(() => {
      const roles = new Set<string>();
      data.phases.forEach(p => p.tasks.forEach(t => t.workUnits.forEach(u => roles.add(u.role))));
      return ['All', ...Array.from(roles).sort()];
  }, [data]);

  const handleUpdateWorkUnit = (updatedUnit: WorkUnit) => {
      if (!onUpdateData) return;

      const newData = { ...data };
      let found = false;
      newData.phases = newData.phases.map(phase => ({
          ...phase,
          tasks: phase.tasks.map(task => ({
              ...task,
              workUnits: task.workUnits.map(unit => {
                  if (unit.id === updatedUnit.id) {
                      found = true;
                      return updatedUnit;
                  }
                  return unit;
              })
          }))
      }));

      if (found) {
          onUpdateData(newData);
          setIsSaved(false); // Mark as unsaved
      }
  };

  const handleCopyQuick = async () => {
    const timestamp = new Date().toLocaleDateString('vi-VN');
    
    // ==========================================
    // 1. PLAIN TEXT GENERATION (Comprehensive)
    // ==========================================
    let plainText = `PROBREAKDOWN REPORT - ${data.title.toUpperCase()}\n`;
    plainText += `Tier: ${data.tier} | Generated: ${timestamp}\n`;
    plainText += `Description: ${data.description}\n\n`;

    // Governance
    if (data.governance) {
        plainText += `=== GOVERNANCE ===\n`;
        plainText += `Owner: ${data.governance.owner}\n`;
        plainText += `Version: ${data.governance.version}\n`;
        plainText += `Review Cycle: ${data.governance.reviewCycle}\n`;
        plainText += `Last Updated: ${data.governance.lastUpdated || 'N/A'}\n\n`;
    }

    // Process Flow
    if (data.upstream?.length || data.downstream?.length) {
        plainText += `=== PROCESS FLOW ===\n`;
        if (data.upstream?.length) {
            plainText += `[Upstream / Input]:\n`;
            data.upstream.forEach(u => plainText += `  <- ${u.processName}: ${u.description}\n`);
        }
        plainText += `[Current]: ${data.title}\n`;
        if (data.downstream?.length) {
            plainText += `[Downstream / Output]:\n`;
            data.downstream.forEach(d => plainText += `  -> ${d.processName}: ${d.description}\n`);
        }
        plainText += `\n`;
    }

    // KPIs
    if (data.kpiMatrix?.length) {
        plainText += `=== KPI MATRIX ===\n`;
        data.kpiMatrix.forEach(k => {
            plainText += `- ${k.metric}: ${k.target} (${k.type} - ${k.level})\n`;
        });
        plainText += `\n`;
    }

    // Communication
    if (data.communicationPlan?.length) {
        plainText += `=== COMMUNICATION PLAN ===\n`;
        data.communicationPlan.forEach(c => {
            plainText += `- ${c.channel} (${c.frequency}): ${c.purpose} [Owner: ${c.owner}]\n`;
        });
        plainText += `\n`;
    }

    // WBS
    plainText += `=== WORK BREAKDOWN STRUCTURE ===\n`;
    data.phases.forEach((phase) => {
        plainText += `PHASE ${phase.wbsId}: ${phase.title.toUpperCase()}\n`;
        if (phase.qualityGate?.length) plainText += `  DoD: ${phase.qualityGate.join(', ')}\n`;
        if (phase.frameworks?.length) plainText += `  Frameworks: ${phase.frameworks.join(', ')}\n`;
        
        phase.tasks.forEach((task) => {
            plainText += `  TASK ${task.wbsId}: ${task.title}\n`;
            task.workUnits.forEach(unit => {
                plainText += `    [${unit.wbsId}] ${unit.action}\n`;
                plainText += `      Output: ${unit.output}\n`;
                plainText += `      Role: ${unit.role} (R) | Time: ${unit.estimatedDuration}\n`;
                if(unit.raci?.accountable) plainText += `      Accountable: ${unit.raci.accountable}\n`;
                if(unit.risk) plainText += `      ⚠️ RISK: ${unit.risk} -> ${unit.mitigation}\n`;
                if(unit.tools?.length) plainText += `      Tools: ${unit.tools.join(', ')}\n`;
            });
            plainText += `\n`;
        });
    });

    // Retro
    if (data.retroQuestions?.length) {
        plainText += `=== RETROSPECTIVE QUESTIONS ===\n`;
        data.retroQuestions.forEach((q, i) => plainText += `${i+1}. ${q}\n`);
    }

    // ==========================================
    // 2. HTML GENERATION (Rich Text)
    // ==========================================
    let html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; max-width: 800px; line-height: 1.5;">
        <div style="border-bottom: 2px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 24px;">
            <h1 style="color: #4f46e5; margin: 0 0 8px 0; font-size: 24px;">${data.title}</h1>
            <p style="margin: 0; color: #64748b; font-size: 14px;">
                <strong>Tier:</strong> <span style="background-color: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-size: 12px;">${data.tier}</span> 
                &nbsp;|&nbsp; 
                <strong>Date:</strong> ${timestamp}
            </p>
            <p style="margin: 8px 0 0 0; font-style: italic; color: #475569;">${data.description}</p>
        </div>
    `;

    // Governance
    if (data.governance) {
        html += `
        <div style="background-color: #f8fafc; padding: 12px; border-radius: 8px; border: 1px solid #e2e8f0; margin-bottom: 24px;">
            <h3 style="margin-top: 0; margin-bottom: 8px; font-size: 14px; text-transform: uppercase; color: #64748b;">Governance</h3>
            <table style="width: 100%; border-collapse: collapse;">
                <tr>
                    <td style="padding: 4px 12px 4px 0; border-right: 1px solid #e2e8f0;">
                        <div style="font-size: 10px; text-transform: uppercase; color: #94a3b8; font-weight: bold;">Owner</div>
                        <div style="font-weight: 500;">${data.governance.owner}</div>
                    </td>
                    <td style="padding: 4px 12px; border-right: 1px solid #e2e8f0;">
                        <div style="font-size: 10px; text-transform: uppercase; color: #94a3b8; font-weight: bold;">Version</div>
                        <div style="font-weight: 500;">${data.governance.version}</div>
                    </td>
                    <td style="padding: 4px 12px;">
                        <div style="font-size: 10px; text-transform: uppercase; color: #94a3b8; font-weight: bold;">Review Cycle</div>
                        <div style="font-weight: 500;">${data.governance.reviewCycle}</div>
                    </td>
                </tr>
            </table>
        </div>`;
    }

    // Process Flow (New HTML Section)
    if (data.upstream?.length || data.downstream?.length) {
        html += `<h3 style="color: #334155; font-size: 18px; border-left: 4px solid #6366f1; padding-left: 12px; margin-bottom: 12px;">Process Flow</h3>`;
        html += `<div style="display: flex; gap: 8px; align-items: flex-start; margin-bottom: 24px; font-size: 13px;">`;
        
        if (data.upstream?.length) {
             html += `<div style="flex: 1; border: 1px dashed #cbd5e1; padding: 8px; border-radius: 4px; background: #f8fafc;">
                <div style="font-weight: bold; color: #64748b; font-size: 11px; margin-bottom: 4px;">INPUT (UPSTREAM)</div>
                ${data.upstream.map(u => `<div style="margin-bottom: 4px;"><strong>${u.processName}</strong><br/><span style="color: #64748b;">${u.description}</span></div>`).join('')}
             </div>`;
             html += `<div style="align-self: center; color: #cbd5e1;">&rarr;</div>`;
        }
        
        html += `<div style="flex: 1; border: 2px solid #e0e7ff; padding: 8px; border-radius: 4px; background: #eef2ff; text-align: center;">
             <div style="font-weight: bold; color: #4338ca;">${data.title}</div>
        </div>`;

        if (data.downstream?.length) {
             html += `<div style="align-self: center; color: #cbd5e1;">&rarr;</div>`;
             html += `<div style="flex: 1; border: 1px dashed #cbd5e1; padding: 8px; border-radius: 4px; background: #f8fafc;">
                <div style="font-weight: bold; color: #64748b; font-size: 11px; margin-bottom: 4px;">OUTPUT (DOWNSTREAM)</div>
                ${data.downstream.map(d => `<div style="margin-bottom: 4px;"><strong>${d.processName}</strong><br/><span style="color: #64748b;">${d.description}</span></div>`).join('')}
             </div>`;
        }
        html += `</div>`;
    }

    // KPI Matrix
    if (data.kpiMatrix?.length) {
        html += `<h3 style="color: #334155; font-size: 18px; border-left: 4px solid #10b981; padding-left: 12px; margin-bottom: 12px;">Key Performance Indicators (KPIs)</h3>`;
        html += `<table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 24px; border: 1px solid #e2e8f0;">
            <thead>
                <tr style="background-color: #f1f5f9; text-align: left;">
                    <th style="padding: 8px 12px; border-bottom: 1px solid #cbd5e1;">Metric</th>
                    <th style="padding: 8px 12px; border-bottom: 1px solid #cbd5e1;">Target</th>
                    <th style="padding: 8px 12px; border-bottom: 1px solid #cbd5e1;">Type</th>
                </tr>
            </thead>
            <tbody>`;
        data.kpiMatrix.forEach(k => {
            html += `<tr style="border-bottom: 1px solid #e2e8f0;">
                <td style="padding: 8px 12px;">${k.metric}</td>
                <td style="padding: 8px 12px;"><strong>${k.target}</strong></td>
                <td style="padding: 8px 12px;"><span style="background-color: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-size: 12px;">${k.type}</span></td>
            </tr>`;
        });
        html += `</tbody></table>`;
    }

    // Communication
    if (data.communicationPlan?.length) {
        html += `<h3 style="color: #334155; font-size: 18px; border-left: 4px solid #3b82f6; padding-left: 12px; margin-bottom: 12px;">Communication Plan</h3>`;
        html += `<ul style="margin-bottom: 24px; padding-left: 20px;">`;
        data.communicationPlan.forEach(c => {
            html += `<li style="margin-bottom: 6px;"><strong>${c.channel}</strong> (${c.frequency}): ${c.purpose} <span style="font-size: 12px; color: #64748b;">(Owner: ${c.owner})</span></li>`;
        });
        html += `</ul>`;
    }

    // WBS Detail
    html += `<h2 style="color: #1e293b; font-size: 20px; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; margin-top: 32px; margin-bottom: 16px;">Detailed Work Breakdown Structure</h2>`;
    
    data.phases.forEach((phase) => {
        html += `<div style="margin-bottom: 24px;">`;
        html += `<h3 style="background-color: #e0e7ff; color: #3730a3; padding: 8px 12px; border-radius: 6px; font-size: 16px; margin-bottom: 12px;">${phase.wbsId}. ${phase.title.toUpperCase()}</h3>`;
        
        let meta = [];
        if (phase.qualityGate?.length) meta.push(`<strong>DoD:</strong> ${phase.qualityGate.join(', ')}`);
        if (phase.frameworks?.length) meta.push(`<strong>Frameworks:</strong> ${phase.frameworks.join(', ')}`);
        
        if (meta.length) {
             html += `<div style="margin: -8px 0 16px 4px; font-size: 13px; color: #475569; background: #f8fafc; padding: 8px; border-left: 3px solid #cbd5e1;">${meta.join('<br/>')}</div>`;
        }

        phase.tasks.forEach((task) => {
            html += `<div style="margin-left: 12px; margin-bottom: 16px;">`;
            html += `<h4 style="font-size: 15px; color: #475569; margin-bottom: 8px; font-weight: bold;">${task.wbsId} - ${task.title}</h4>`;
            
            html += `<table style="width: 100%; border-collapse: separate; border-spacing: 0 8px;">`;
            task.workUnits.forEach(unit => {
                const priorityColor = unit.priority === 'High' ? '#fee2e2' : unit.priority === 'Medium' ? '#fef3c7' : '#e0f2fe';
                const priorityText = unit.priority === 'High' ? '#b91c1c' : unit.priority === 'Medium' ? '#b45309' : '#0369a1';
                
                html += `<tr><td style="background-color: #fff; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px;">`;
                
                // Header of Unit
                html += `<div style="display: flex; align-items: baseline; margin-bottom: 4px;">`;
                html += `<span style="font-family: monospace; background: #f1f5f9; color: #64748b; padding: 2px 6px; border-radius: 4px; font-weight: bold; margin-right: 8px; font-size: 12px;">${unit.wbsId}</span>`;
                html += `<strong style="font-size: 15px; color: #1e293b; margin-right: 8px;">${unit.action}</strong>`;
                if (unit.priority) {
                    html += `<span style="background-color: ${priorityColor}; color: ${priorityText}; font-size: 11px; padding: 2px 6px; border-radius: 10px; font-weight: bold; text-transform: uppercase;">${unit.priority}</span>`;
                }
                html += `</div>`;

                // Body of Unit
                html += `<div style="font-size: 13px; color: #334155; margin-left: 4px;">`;
                html += `<div style="margin-bottom: 4px;"><strong>Output:</strong> ${unit.output}</div>`;
                html += `<div style="margin-bottom: 4px;">`;
                html += `<span style="margin-right: 12px;">👤 <strong>R:</strong> ${unit.role}</span>`;
                if(unit.raci?.accountable) html += `<span style="margin-right: 12px;">👑 <strong>A:</strong> ${unit.raci.accountable}</span>`;
                html += `<span>⏱️ <strong>Time:</strong> ${unit.estimatedDuration}</span>`;
                html += `</div>`;
                
                if (unit.risk) {
                    html += `<div style="margin-top: 6px; padding: 6px; background-color: #fff7ed; border-left: 3px solid #f97316; color: #c2410c; border-radius: 2px;">⚠️ <strong>Risk:</strong> ${unit.risk}`;
                    if(unit.mitigation) html += `<br/><span style="font-style:italic; font-size:12px">Mitigation: ${unit.mitigation}</span>`;
                    html += `</div>`;
                }
                
                if (unit.tools?.length) {
                    html += `<div style="margin-top: 4px; font-size: 12px; color: #64748b;">🛠 Tools: ${unit.tools.join(', ')}</div>`;
                }
                
                // Substeps Checklists
                if (unit.substeps?.length) {
                     html += `<ul style="margin: 6px 0 0 0; padding-left: 16px; font-size: 12px; color: #475569;">`;
                     unit.substeps.forEach(s => html += `<li>${s}</li>`);
                     html += `</ul>`;
                }

                html += `</div>`; // end body

                html += `</td></tr>`;
            });
            html += `</table>`;
            html += `</div>`;
        });
        html += `</div>`;
    });
    
    // Retro Questions
    if (data.retroQuestions?.length) {
        html += `<h3 style="color: #334155; font-size: 18px; border-left: 4px solid #8b5cf6; padding-left: 12px; margin-bottom: 12px;">Retrospective Questions</h3>`;
        html += `<ol style="margin-bottom: 24px; padding-left: 20px;">`;
        data.retroQuestions.forEach(q => {
            html += `<li style="margin-bottom: 6px;">${q}</li>`;
        });
        html += `</ol>`;
    }

    html += `</div>`; // End container

    try {
        const textBlob = new Blob([plainText], { type: 'text/plain' });
        const htmlBlob = new Blob([html], { type: 'text/html' });
        
        // This ClipboardItem API allows pasting formatted text into Word/Docs
        await navigator.clipboard.write([
            new ClipboardItem({
                'text/plain': textBlob,
                'text/html': htmlBlob
            })
        ]);
        
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
    } catch (e) {
        // Fallback for browsers that might block the ClipboardItem API
        console.warn("Rich copy failed, falling back to plain text", e);
        try {
            await navigator.clipboard.writeText(plainText);
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        } catch (err) {
            alert('Không thể copy vào clipboard');
        }
    }
  };

  const escapeCSV = (str: string | undefined) => {
    if (!str) return "";
    return `"${str.replace(/"/g, '""')}"`;
  };

  const handleExportCSV = () => {
    let csvContent = "\uFEFF"; // BOM for UTF-8 in Excel

    // --- SECTION 1: PROJECT HEADER & METADATA ---
    csvContent += `PROBREAKDOWN REPORT - ${escapeCSV(data.title.toUpperCase())}\n`;
    csvContent += `Tier,${escapeCSV(data.tier)}\n`;
    csvContent += `Description,${escapeCSV(data.description)}\n`;
    
    if (data.governance) {
        csvContent += `Owner,${escapeCSV(data.governance.owner)}\n`;
        csvContent += `Version,${escapeCSV(data.governance.version)}\n`;
        csvContent += `Review Cycle,${escapeCSV(data.governance.reviewCycle)}\n`;
    }
    csvContent += "\n";

    // --- SECTION 2: KPIs & FLOW ---
    if (data.kpiMatrix?.length) {
        csvContent += "--- KPI MATRIX ---\n";
        csvContent += "Metric,Target,Type,Level\n";
        data.kpiMatrix.forEach(k => {
            csvContent += `${escapeCSV(k.metric)},${escapeCSV(k.target)},${escapeCSV(k.type)},${escapeCSV(k.level)}\n`;
        });
        csvContent += "\n";
    }

    if (data.upstream?.length || data.downstream?.length) {
        csvContent += "--- PROCESS FLOW ---\n";
        csvContent += "Direction,Process Name,Description\n";
        data.upstream?.forEach(u => csvContent += `Upstream,${escapeCSV(u.processName)},${escapeCSV(u.description)}\n`);
        data.downstream?.forEach(d => csvContent += `Downstream,${escapeCSV(d.processName)},${escapeCSV(d.description)}\n`);
        csvContent += "\n";
    }

    // --- SECTION 3: WBS DETAILS ---
    csvContent += "--- WORK BREAKDOWN STRUCTURE ---\n";
    csvContent += "WBS ID,Phase,DoD,Task,Priority,Work Unit,Output,SLA,Responsible (R),Accountable (A),Consulted (C),Informed (I),Duration,Predecessors,Tools,Template,Risk,Mitigation\n";

    data.phases.forEach(phase => {
        const dod = phase.qualityGate ? phase.qualityGate.join("; ") : "";
        phase.tasks.forEach(task => {
            task.workUnits.forEach(unit => {
                const tools = unit.tools ? unit.tools.join("; ") : "";
                const preds = unit.dependencies ? unit.dependencies.join("; ") : "";
                const raciC = unit.raci?.consulted ? unit.raci.consulted.join("; ") : "";
                const raciI = unit.raci?.informed ? unit.raci.informed.join("; ") : "";
                
                const row = [
                    unit.wbsId,
                    phase.title,
                    dod,
                    task.title,
                    unit.priority || "Normal",
                    unit.action,
                    unit.output,
                    unit.sla || "",
                    unit.raci?.responsible || unit.role,
                    unit.raci?.accountable || "",
                    raciC,
                    raciI,
                    unit.estimatedDuration,
                    preds,
                    tools,
                    unit.template || "",
                    unit.risk || "",
                    unit.mitigation || ""
                ].map(escapeCSV).join(",");
                
                csvContent += row + "\n";
            });
        });
    });

    // --- SECTION 4: RETRO ---
    if (data.retroQuestions?.length) {
        csvContent += "\n--- RETRO QUESTIONS ---\n";
        data.retroQuestions.forEach((q, i) => {
            csvContent += `${i+1},${escapeCSV(q)}\n`;
        });
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${data.title.replace(/\s+/g, '_')}_Full_Report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportMarkdown = () => {
    let md = `# ${data.title}\n\n`;
    md += `**Tier:** ${data.tier} | **Date:** ${new Date().toLocaleDateString('vi-VN')}\n\n`;
    md += `> ${data.description}\n\n`;

    // Governance
    if (data.governance) {
        md += `## Governance\n\n`;
        md += `| Owner | Version | Review Cycle | Last Updated |\n`;
        md += `|---|---|---|---|\n`;
        md += `| ${data.governance.owner} | ${data.governance.version} | ${data.governance.reviewCycle} | ${data.governance.lastUpdated || '-'} |\n\n`;
    }

    // Process Flow
    if (data.upstream?.length || data.downstream?.length) {
        md += `## Process Flow\n\n`;
        if (data.upstream?.length) {
            md += `### Upstream (Inputs)\n`;
            data.upstream.forEach(u => md += `- **${u.processName}**: ${u.description}\n`);
            md += `\n`;
        }
        if (data.downstream?.length) {
            md += `### Downstream (Outputs)\n`;
            data.downstream.forEach(d => md += `- **${d.processName}**: ${d.description}\n`);
            md += `\n`;
        }
    }

    // KPI Matrix
    if (data.kpiMatrix?.length) {
        md += `## KPI Matrix\n\n`;
        md += `| Metric | Target | Type | Level |\n`;
        md += `|---|---|---|---|\n`;
        data.kpiMatrix.forEach(k => {
            md += `| ${k.metric} | **${k.target}** | ${k.type} | ${k.level === 'Phase' ? (k.phaseRef || 'Phase') : 'Process'} |\n`;
        });
        md += `\n`;
    }

    // Communication Plan
    if (data.communicationPlan?.length) {
        md += `## Communication Plan\n\n`;
        data.communicationPlan.forEach(c => {
            md += `- **${c.channel}** (${c.frequency}): ${c.purpose} *(Owner: ${c.owner})*\n`;
        });
        md += `\n`;
    }
    
    // WBS
    md += `## Detailed Work Breakdown Structure\n\n`;
    data.phases.forEach((phase) => {
        md += `### ${phase.wbsId}. ${phase.title}\n`;
        if(phase.qualityGate?.length) md += `**Definition of Done:** ${phase.qualityGate.join(', ')}\n\n`;
        if(phase.frameworks?.length) md += `**Frameworks:** ${phase.frameworks.join(', ')}\n\n`;

        phase.tasks.forEach(t => {
            md += `#### ${t.wbsId} - ${t.title}\n`;
            t.workUnits.forEach(u => {
                const priorityIcon = u.priority === 'High' ? '🔴' : u.priority === 'Medium' ? '🟡' : '🔵';
                md += `\n**[${u.wbsId}] ${u.action}** ${priorityIcon}\n`;
                md += `- **Output:** ${u.output}\n`;
                md += `- **RACI:** R: ${u.raci?.responsible || u.role}, A: ${u.raci?.accountable || '-'}\n`;
                md += `- **Time:** ${u.estimatedDuration}`;
                if (u.sla) md += ` | **SLA:** ${u.sla}`;
                md += `\n`;
                
                if(u.risk) md += `- ⚠️ **Risk:** ${u.risk} (Mitigation: ${u.mitigation})\n`;
                if(u.tools?.length) md += `- 🛠 **Tools:** ${u.tools.join(', ')}\n`;
                if(u.substeps?.length) {
                    u.substeps.forEach(s => md += `  - [ ] ${s}\n`);
                }
            });
            md += `\n---\n`;
        });
    });

    // Retro
    if (data.retroQuestions?.length) {
        md += `## Retrospective Questions\n\n`;
        data.retroQuestions.forEach((q, i) => md += `${i+1}. ${q}\n`);
    }

    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${data.title.replace(/\s+/g, '_')}_Full.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleExportImage = async () => {
    if (!contentRef.current) return;
    setIsSavingImg(true);
    await new Promise(resolve => setTimeout(resolve, 100));

    try {
      const canvas = await html2canvas(contentRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#f8fafc',
        logging: false,
        allowTaint: true,
      });

      const image = canvas.toDataURL("image/png");
      const link = document.createElement('a');
      link.href = image;
      link.download = `${data.title.replace(/\s+/g, '_')}_WBS.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      alert(`Lỗi: ${(err as Error).message}`);
    } finally {
      setIsSavingImg(false);
    }
  };

  const handleSaveClick = () => {
    onSaveToLibrary(data);
    setIsSaved(true);
  };

  return (
    <div className="max-w-6xl mx-auto pb-20 animate-fade-in">
      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 sticky top-20 z-40">
          <div className="flex bg-white/90 backdrop-blur border border-slate-200 p-1 rounded-lg shadow-sm overflow-x-auto max-w-[100vw]">
             <button onClick={() => setActiveTab('details')} className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap flex items-center gap-1.5 ${activeTab === 'details' ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}>
                <Layers size={14} /> WBS
             </button>
             <button onClick={() => setActiveTab('overview')} className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap flex items-center gap-1.5 ${activeTab === 'overview' ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}>
                <Flag size={14} /> Overview & KPIs
             </button>
             <button onClick={() => setActiveTab('flow')} className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap flex items-center gap-1.5 ${activeTab === 'flow' ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}>
                <GitPullRequest size={14} /> Governance & Flow
             </button>
             <button onClick={() => setActiveTab('gantt')} className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap flex items-center gap-1.5 ${activeTab === 'gantt' ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}>
                <CalendarRange size={14} /> Gantt Chart
             </button>
             <button onClick={() => setActiveTab('raci')} className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap flex items-center gap-1.5 ${activeTab === 'raci' ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}>
                <Users size={14} /> RACI Matrix
             </button>
             <button onClick={() => setActiveTab('risks')} className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap flex items-center gap-1.5 ${activeTab === 'risks' ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}>
                <ShieldAlert size={14} /> Risks & Plans
             </button>
             <button onClick={() => setActiveTab('retro')} className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap flex items-center gap-1.5 ${activeTab === 'retro' ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}>
                <RotateCw size={14} /> Improve
             </button>
          </div>

          <div className="bg-white/90 backdrop-blur border border-slate-200 p-1.5 rounded-lg shadow-lg flex gap-2 ml-auto">
            <button onClick={() => setIsEditMode(!isEditMode)} className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded transition-colors ${isEditMode ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'text-slate-700 hover:bg-slate-100'}`} title="Chế độ chỉnh sửa">
                {isEditMode ? <Check size={16} /> : <Edit3 size={16} />}
                <span className="hidden sm:inline">{isEditMode ? 'Done Editing' : 'Edit'}</span>
            </button>
            <div className="w-px bg-slate-200 h-8 mx-1"></div>
            <button onClick={onReset} className="p-2 text-slate-600 hover:bg-slate-100 rounded" title="Tạo mới"><RefreshCw size={16} /></button>
            <div className="w-px bg-slate-200 h-8 mx-1"></div>
            <button onClick={handleSaveClick} className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded transition-colors ${isSaved ? 'text-emerald-600 bg-emerald-50' : 'text-slate-700 hover:bg-slate-100'}`}><Save size={16} /> <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span></button>
            <button onClick={handleCopyQuick} className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded transition-colors ml-1 ${isCopied ? 'text-emerald-600 bg-emerald-50' : 'text-slate-700 hover:bg-slate-100'}`} title="Copy Full Content (Rich Text & Plain Text)">{isCopied ? <Check size={16} /> : <Copy size={16} />} <span className="hidden sm:inline">Copy All</span></button>
            <div className="flex items-center bg-slate-50 rounded border border-slate-200 ml-1">
                <button onClick={handleExportCSV} className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-l"><FileSpreadsheet size={16} /><span className="hidden sm:inline">Excel</span></button>
                <button onClick={handleExportMarkdown} className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-r border-l border-slate-200"><FileText size={16} /><span className="hidden sm:inline">MD</span></button>
            </div>
            <button onClick={handleExportImage} disabled={isSavingImg} className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded ml-1"><ImageIcon size={16} /></button>
          </div>
      </div>

      <div ref={contentRef} className="bg-slate-50 p-4 sm:p-8 rounded-xl min-h-[600px] border border-slate-200 shadow-inner">
        {/* Main Header */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
            <div className="flex justify-between items-start">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                            data.tier === 'Deep-dive' ? 'bg-purple-100 text-purple-700' :
                            data.tier === 'Quick' ? 'bg-emerald-100 text-emerald-700' :
                            'bg-indigo-100 text-indigo-700'
                        }`}>
                           {data.tier} Mode
                        </span>
                        <h1 className="text-2xl font-bold text-slate-900">{data.title}</h1>
                    </div>
                    <p className="text-slate-500">{data.description}</p>
                </div>
                {activeTab === 'details' && (
                    <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg p-1">
                        <Filter size={14} className="text-slate-400 ml-2" />
                        <select 
                            value={selectedRole} 
                            onChange={(e) => setSelectedRole(e.target.value)}
                            className="bg-transparent text-xs font-medium text-slate-600 border-none focus:ring-0 cursor-pointer"
                        >
                            {allRoles.map(role => (
                                <option key={role} value={role}>{role === 'All' ? 'All Roles' : role}</option>
                            ))}
                        </select>
                    </div>
                )}
            </div>
        </div>

        {/* --- TAB CONTENT --- */}
        
        {/* 1. OVERVIEW & KPI TAB */}
        {activeTab === 'overview' && (
             <div className="space-y-6 animate-fade-in">
                {/* KPI Matrix */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="p-4 border-b border-slate-100 bg-emerald-50/50 flex items-center gap-2">
                         <Target size={20} className="text-emerald-600" />
                         <h3 className="font-bold text-lg text-slate-800">Process KPI Matrix</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left text-slate-600">
                             <thead className="text-xs text-slate-700 uppercase bg-slate-100/50">
                                 <tr>
                                     <th className="px-6 py-3">Metric</th>
                                     <th className="px-6 py-3">Target</th>
                                     <th className="px-6 py-3">Type</th>
                                     <th className="px-6 py-3">Level / Scope</th>
                                 </tr>
                             </thead>
                             <tbody className="divide-y divide-slate-100">
                                 {data.kpiMatrix?.map((kpi, idx) => (
                                     <tr key={idx} className="hover:bg-slate-50">
                                         <td className="px-6 py-4 font-medium text-slate-900">{kpi.metric}</td>
                                         <td className="px-6 py-4">
                                            <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs font-bold">{kpi.target}</span>
                                         </td>
                                         <td className="px-6 py-4">
                                             <span className={`text-xs px-2 py-0.5 rounded border ${
                                                 kpi.type === 'Outcome' ? 'bg-purple-50 text-purple-700 border-purple-100' :
                                                 kpi.type === 'Output' ? 'bg-blue-50 text-blue-700 border-blue-100' :
                                                 'bg-orange-50 text-orange-700 border-orange-100'
                                             }`}>{kpi.type}</span>
                                         </td>
                                         <td className="px-6 py-4 text-slate-500 text-xs">
                                             {kpi.level === 'Process' ? (
                                                 <span className="font-bold text-slate-700">TOÀN TRÌNH</span>
                                             ) : (
                                                 <>Phase: {kpi.phaseRef || 'N/A'}</>
                                             )}
                                         </td>
                                     </tr>
                                 )) || <tr><td colSpan={4} className="px-6 py-4 text-center text-slate-400">Chưa có dữ liệu KPI</td></tr>}
                             </tbody>
                        </table>
                    </div>
                </div>

                {/* Communication Plan */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                     <div className="flex items-center gap-2 mb-4 text-blue-600">
                        <MessageSquare size={20} />
                        <h3 className="font-bold text-lg">Communication Rhythm</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {data.communicationPlan?.map((comm, idx) => (
                            <div key={idx} className="p-3 bg-blue-50/50 rounded-lg border border-blue-100 text-sm">
                                <div className="flex justify-between items-start mb-1">
                                    <span className="font-bold text-blue-800">{comm.channel}</span>
                                    <span className="text-xs bg-white border border-blue-200 text-blue-600 px-1.5 py-0.5 rounded">{comm.frequency}</span>
                                </div>
                                <div className="text-slate-600 mb-1 h-10 overflow-hidden text-ellipsis line-clamp-2">{comm.purpose}</div>
                                <div className="text-xs text-slate-400 flex items-center gap-1 border-t border-blue-100 pt-2 mt-2">
                                    <Users size={12} /> Owner: {comm.owner}
                                </div>
                            </div>
                        )) || <p className="text-slate-400 text-sm italic col-span-3">Không có dữ liệu Communication</p>}
                    </div>
                </div>
             </div>
        )}

        {/* 2. GOVERNANCE & FLOW TAB */}
        {activeTab === 'flow' && (
            <div className="space-y-6 animate-fade-in">
                 {/* Visual Flow */}
                 <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 flex flex-col md:flex-row items-center justify-center gap-4 text-center">
                     {/* Upstream */}
                     <div className="flex-1 w-full md:w-auto p-4 rounded-lg border border-dashed border-slate-300 bg-slate-50">
                        <div className="text-xs font-bold text-slate-400 uppercase mb-2">Upstream (Đầu vào)</div>
                        {data.upstream?.map((link, idx) => (
                            <div key={idx} className="mb-2 last:mb-0">
                                <div className="font-bold text-slate-700">{link.processName}</div>
                                <div className="text-xs text-slate-500">{link.description}</div>
                            </div>
                        )) || <span className="text-slate-400 italic">None</span>}
                     </div>

                     <div className="text-slate-300 rotate-90 md:rotate-0"><ArrowRightSimple /></div>

                     {/* Current Process */}
                     <div className="flex-1 w-full md:w-auto p-6 rounded-xl border-2 border-indigo-100 bg-indigo-50/50 shadow-sm relative">
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">Current Scope</div>
                        <div className="font-extrabold text-indigo-900 text-lg">{data.title}</div>
                        <div className="text-indigo-600/70 text-sm mt-1">{data.phases.length} Phases</div>
                     </div>

                     <div className="text-slate-300 rotate-90 md:rotate-0"><ArrowRightSimple /></div>

                     {/* Downstream */}
                     <div className="flex-1 w-full md:w-auto p-4 rounded-lg border border-dashed border-slate-300 bg-slate-50">
                        <div className="text-xs font-bold text-slate-400 uppercase mb-2">Downstream (Đầu ra)</div>
                        {data.downstream?.map((link, idx) => (
                            <div key={idx} className="mb-2 last:mb-0">
                                <div className="font-bold text-slate-700">{link.processName}</div>
                                <div className="text-xs text-slate-500">{link.description}</div>
                            </div>
                        )) || <span className="text-slate-400 italic">None</span>}
                     </div>
                 </div>

                 {/* Governance Card */}
                 {data.governance && (
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                        <div className="flex items-center gap-2 mb-4 text-slate-800">
                            <Network size={20} />
                            <h3 className="font-bold text-lg">Governance Framework</h3>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                            <div>
                                <div className="text-xs text-slate-500 uppercase tracking-wide font-semibold mb-1">Process Owner</div>
                                <div className="font-medium text-slate-900">{data.governance.owner}</div>
                            </div>
                            <div>
                                <div className="text-xs text-slate-500 uppercase tracking-wide font-semibold mb-1">Review Cycle</div>
                                <div className="font-medium text-slate-900">{data.governance.reviewCycle}</div>
                            </div>
                            <div>
                                <div className="text-xs text-slate-500 uppercase tracking-wide font-semibold mb-1">Version</div>
                                <div className="font-medium text-slate-900">{data.governance.version}</div>
                            </div>
                            <div>
                                <div className="text-xs text-slate-500 uppercase tracking-wide font-semibold mb-1">Last Updated</div>
                                <div className="font-medium text-slate-900">{data.governance.lastUpdated || 'Today'}</div>
                            </div>
                        </div>
                    </div>
                 )}
            </div>
        )}

        {/* 3. RACI MATRIX TAB */}
        {activeTab === 'raci' && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-fade-in">
                 <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
                    <Users size={18} className="text-indigo-600" />
                    <h3 className="font-bold text-slate-800">RACI Matrix (Responsible - Accountable - Consulted - Informed)</h3>
                 </div>
                 <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-slate-600">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-100 border-b border-slate-200">
                            <tr>
                                <th scope="col" className="px-6 py-3 min-w-[100px]">WBS ID</th>
                                <th scope="col" className="px-6 py-3 min-w-[250px]">Work Unit</th>
                                <th scope="col" className="px-6 py-3 bg-indigo-50/50 text-indigo-700">R (Doer)</th>
                                <th scope="col" className="px-6 py-3 bg-amber-50/50 text-amber-700">A (Owner)</th>
                                <th scope="col" className="px-6 py-3">C (Consult)</th>
                                <th scope="col" className="px-6 py-3">I (Inform)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.phases.map(phase => 
                                phase.tasks.map(task => 
                                    task.workUnits.map(unit => (
                                        <tr key={unit.id} className="bg-white border-b hover:bg-slate-50">
                                            <td className="px-6 py-4 font-mono text-xs">{unit.wbsId}</td>
                                            <td className="px-6 py-4 font-medium text-slate-900">{unit.action}</td>
                                            <td className="px-6 py-4 bg-indigo-50/20 font-semibold">{unit.raci?.responsible || unit.role}</td>
                                            <td className="px-6 py-4 bg-amber-50/20">{unit.raci?.accountable || '-'}</td>
                                            <td className="px-6 py-4">{unit.raci?.consulted?.join(', ') || '-'}</td>
                                            <td className="px-6 py-4">{unit.raci?.informed?.join(', ') || '-'}</td>
                                        </tr>
                                    ))
                                )
                            )}
                        </tbody>
                    </table>
                 </div>
            </div>
        )}

        {/* 4. RISKS TAB */}
        {activeTab === 'risks' && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-fade-in p-6">
                <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
                    <ShieldAlert size={24} className="text-orange-600" />
                    <div>
                        <h3 className="font-bold text-xl text-slate-900">Risk Log & Fallback Plans</h3>
                        <p className="text-slate-500 text-sm">Các rủi ro tiềm ẩn và phương án dự phòng đã được xác định.</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                    {data.phases.flatMap(p => p.tasks.flatMap(t => t.workUnits.filter(u => u.risk))).length === 0 ? (
                        <div className="text-center py-10 text-slate-400">Không có rủi ro lớn nào được ghi nhận.</div>
                    ) : (
                        data.phases.map(phase => 
                            phase.tasks.map(task => 
                                task.workUnits.filter(u => u.risk).map(unit => (
                                    <div key={unit.id} className="border border-orange-200 rounded-lg p-4 bg-orange-50/30 hover:bg-orange-50 transition-colors flex flex-col md:flex-row gap-4">
                                        <div className="md:w-1/4 shrink-0">
                                            <div className="text-xs font-mono text-orange-600 bg-orange-100 inline-block px-1.5 py-0.5 rounded mb-1">{unit.wbsId}</div>
                                            <div className="font-bold text-slate-800 text-sm">{unit.action}</div>
                                            <div className="text-xs text-slate-500 mt-1">Owner: {unit.role}</div>
                                        </div>
                                        <div className="md:w-1/3 border-l-2 border-orange-200 pl-4">
                                            <div className="text-xs font-bold text-orange-600 uppercase tracking-wide mb-1">Risk / Impact</div>
                                            <p className="text-sm text-slate-700">{unit.risk}</p>
                                        </div>
                                        <div className="md:w-1/3 border-l-2 border-emerald-200 pl-4">
                                            <div className="text-xs font-bold text-emerald-600 uppercase tracking-wide mb-1">Mitigation / Fallback</div>
                                            <p className="text-sm text-slate-700">{unit.mitigation || 'Theo dõi chặt chẽ'}</p>
                                        </div>
                                    </div>
                                ))
                            )
                        )
                    )}
                </div>
            </div>
        )}

        {/* 5. GANTT CHART TAB */}
        {activeTab === 'gantt' && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-fade-in p-6">
                 <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
                    <CalendarRange size={24} className="text-blue-600" />
                    <div>
                        <h3 className="font-bold text-xl text-slate-900">Interactive Gantt Chart</h3>
                        <p className="text-slate-500 text-sm">Biểu đồ timeline dựa trên thời lượng ước tính và phụ thuộc công việc.</p>
                    </div>
                </div>
                <div className="overflow-x-auto pb-6">
                    <GanttChart phases={data.phases} />
                </div>
            </div>
        )}

        {/* 6. RETRO TAB */}
        {activeTab === 'retro' && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 animate-fade-in">
                 <div className="flex items-center gap-2 mb-6">
                    <RotateCw size={24} className="text-indigo-600" />
                    <div>
                        <h3 className="font-bold text-xl text-slate-900">Continuous Improvement</h3>
                        <p className="text-slate-500 text-sm">Câu hỏi cho buổi Retrospective sau dự án.</p>
                    </div>
                </div>

                <div className="bg-indigo-50 rounded-lg p-6 mb-6 border border-indigo-100">
                    <h4 className="font-bold text-indigo-900 mb-4">Suggested Retro Questions</h4>
                    <ul className="space-y-3">
                        {data.retroQuestions?.map((q, idx) => (
                            <li key={idx} className="flex items-start gap-3 text-indigo-800">
                                <div className="min-w-[24px] h-6 flex items-center justify-center bg-white rounded-full text-xs font-bold border border-indigo-200 shadow-sm">{idx + 1}</div>
                                <span>{q}</span>
                            </li>
                        )) || (
                            <li className="text-indigo-800/60 italic">AI không trả về câu hỏi gợi ý.</li>
                        )}
                    </ul>
                </div>
            </div>
        )}

        {/* 7. DETAILS TAB (DEFAULT) */}
        {activeTab === 'details' && (
            <div className="space-y-8 animate-fade-in">
                {data.phases.map((phase, index) => {
                    // Filter KPIs for this specific phase
                    const phaseKPIs = data.kpiMatrix?.filter(k => k.level === 'Phase' && k.phaseRef === phase.title) || [];
                    
                    return (
                        <PhaseItem 
                            key={phase.id || index} 
                            phase={phase} 
                            index={index} 
                            selectedRole={selectedRole} 
                            isEditing={isEditMode}
                            onUpdateUnit={handleUpdateWorkUnit}
                            kpis={phaseKPIs}
                        />
                    );
                })}
            </div>
        )}
        
        <div className="mt-8 text-center text-slate-400 text-xs italic">
            Generated by ProBreakdown Operating System v2.0
        </div>
      </div>
    </div>
  );
};

// --- GANTT CHART COMPONENT ---
interface GanttItem {
    id: string;
    wbsId: string;
    name: string;
    startHour: number;
    duration: number; // in hours
    endHour: number;
    color: string;
    phase: string;
    dependencies: string[];
}

const GanttChart: React.FC<{ phases: Phase[] }> = ({ phases }) => {
    // 1. Helper to parse duration string to hours
    const parseDuration = (str: string): number => {
        const s = str.toLowerCase();
        let val = parseInt(s.match(/\d+/)?.[0] || '1', 10);
        
        if (s.includes('week') || s.includes('tuần')) return val * 40;
        if (s.includes('day') || s.includes('ngày')) return val * 8;
        if (s.includes('hour') || s.includes('giờ') || s.includes('h')) return val;
        if (s.includes('month') || s.includes('tháng')) return val * 160;
        return 8; // Default to 1 day if unknown
    };

    // 2. Flatten and Calculate Schedule
    const tasks = useMemo(() => {
        const flatList: GanttItem[] = [];
        const phaseColors = ['bg-blue-500', 'bg-emerald-500', 'bg-purple-500', 'bg-amber-500', 'bg-pink-500', 'bg-indigo-500'];
        
        // First pass: create items
        phases.forEach((p, pIdx) => {
            p.tasks.forEach(t => {
                t.workUnits.forEach(u => {
                    flatList.push({
                        id: u.id,
                        wbsId: u.wbsId,
                        name: u.action,
                        duration: parseDuration(u.estimatedDuration),
                        startHour: 0,
                        endHour: 0,
                        phase: p.title,
                        color: phaseColors[pIdx % phaseColors.length],
                        dependencies: u.dependencies || []
                    });
                });
            });
        });

        // Second pass: Calculate schedule based on dependencies
        // Simple topological calculation (limited loops to prevent circular crash)
        let changed = true;
        let loops = 0;
        while (changed && loops < 10) {
            changed = false;
            flatList.forEach(item => {
                let maxDepEnd = 0;
                // If this item has deps, find the max end time of those deps
                if (item.dependencies.length > 0) {
                     // Check against all items in flatList to find matching wbsId
                     item.dependencies.forEach(depWbsId => {
                         const parent = flatList.find(i => i.wbsId === depWbsId);
                         if (parent) {
                             if (parent.endHour > maxDepEnd) maxDepEnd = parent.endHour;
                         }
                     });
                }
                
                if (item.startHour !== maxDepEnd) {
                    item.startHour = maxDepEnd;
                    item.endHour = item.startHour + item.duration;
                    changed = true;
                }
                 // Initial calc for items with 0 start
                if (item.endHour === 0) {
                    item.endHour = item.startHour + item.duration;
                }
            });
            loops++;
        }
        
        return flatList.sort((a, b) => a.startHour - b.startHour);
    }, [phases]);

    const totalDuration = Math.max(...tasks.map(t => t.endHour), 0);
    const pxPerHour = 2; // Scale factor
    
    return (
        <div className="min-w-[800px]">
            {/* Timeline Header */}
            <div className="flex border-b border-slate-200 mb-2 pb-2 sticky top-0 bg-white z-10">
                <div className="w-64 font-bold text-xs text-slate-500 pl-2">TASK NAME</div>
                <div className="flex-1 relative h-6">
                    {/* Simple marks every 40 hours (1 week) */}
                     {Array.from({ length: Math.ceil(totalDuration / 40) + 1 }).map((_, i) => (
                         <div key={i} className="absolute top-0 bottom-0 border-l border-slate-300 pl-1 text-[10px] text-slate-400" style={{ left: `${i * 40 * pxPerHour}px` }}>
                             W{i + 1}
                         </div>
                     ))}
                </div>
            </div>
            
            {/* Rows */}
            <div className="space-y-1">
                {tasks.map(task => (
                    <div key={task.id} className="flex items-center hover:bg-slate-50 py-1 rounded">
                        <div className="w-64 shrink-0 pr-4 pl-2 truncate text-xs font-medium text-slate-700" title={task.name}>
                            <span className="font-mono text-slate-400 mr-2">{task.wbsId}</span>
                            {task.name}
                        </div>
                        <div className="flex-1 relative h-6">
                            <div 
                                className={`absolute h-4 top-1 rounded text-[9px] text-white flex items-center px-2 truncate shadow-sm transition-all hover:opacity-90 cursor-pointer ${task.color}`}
                                style={{
                                    left: `${task.startHour * pxPerHour}px`,
                                    width: `${task.duration * pxPerHour}px`
                                }}
                                title={`${task.name} (${task.duration}h)`}
                            >
                                {task.duration}h
                            </div>
                        </div>
                    </div>
                ))}
            </div>
             <div className="mt-4 text-[10px] text-slate-400 flex items-center gap-4">
                <div>Legend:</div>
                {phases.map((p, idx) => {
                     const phaseColors = ['bg-blue-500', 'bg-emerald-500', 'bg-purple-500', 'bg-amber-500', 'bg-pink-500', 'bg-indigo-500'];
                     return (
                         <div key={idx} className="flex items-center gap-1">
                             <div className={`w-2 h-2 rounded-full ${phaseColors[idx % phaseColors.length]}`}></div>
                             <span>{p.title}</span>
                         </div>
                     )
                })}
             </div>
        </div>
    );
};


// Helper Icon
const ArrowRightSimple = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M12 5L19 12L12 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
);

const PhaseItem: React.FC<{ 
    phase: Phase; 
    index: number; 
    selectedRole: string;
    isEditing: boolean;
    onUpdateUnit: (unit: WorkUnit) => void;
    kpis?: KPI[]; // New prop for mapped KPIs
}> = ({ phase, index, selectedRole, isEditing, onUpdateUnit, kpis }) => {
  const [isOpen, setIsOpen] = useState(true);

  // Filter logic
  const filteredTasks = phase.tasks.map(task => ({
      ...task,
      workUnits: selectedRole === 'All' 
        ? task.workUnits 
        : task.workUnits.filter(u => u.role === selectedRole)
  })).filter(task => task.workUnits.length > 0);

  if (filteredTasks.length === 0 && selectedRole !== 'All') return null;

  return (
    <div className="relative pl-4 md:pl-0">
      <div className="absolute left-0 top-0 bottom-0 w-px bg-slate-200 md:hidden"></div>
      <div className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden mb-4 shadow-sm">
        <div className="w-full bg-slate-100/50 hover:bg-slate-100 transition-colors border-b border-slate-200">
            <button 
            onClick={() => setIsOpen(!isOpen)}
            className="w-full flex items-center justify-between p-4"
            >
            <div className="flex items-center gap-3">
                <div className="flex items-center justify-center h-8 px-2.5 rounded bg-blue-100 text-blue-700 font-bold text-sm border border-blue-200 shadow-sm font-mono">
                    {phase.wbsId}
                </div>
                <div className="text-left">
                    <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        {phase.title}
                    </h3>
                </div>
            </div>
            {isOpen ? <ChevronDown className="text-slate-400" /> : <ChevronRight className="text-slate-400" />}
            </button>
            
            {/* Phase Meta: DoD & Frameworks & KPIs */}
            {isOpen && (
                <div className="px-4 pb-3 flex flex-col gap-2 ml-12">
                    <div className="flex flex-wrap gap-4">
                        {/* Definition of Done */}
                        {phase.qualityGate && phase.qualityGate.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                                <div className="flex items-center gap-1.5 text-xs font-bold text-orange-600 bg-orange-50 px-2 py-1 rounded border border-orange-100">
                                    <ShieldCheck size={14} /> DoD:
                                </div>
                                {phase.qualityGate.map((gate, idx) => (
                                    <div key={idx} className="text-xs text-slate-600 bg-white border border-slate-200 px-2 py-1 rounded flex items-center gap-1">
                                        <Check size={10} className="text-emerald-500" /> {gate}
                                    </div>
                                ))}
                            </div>
                        )}
                        
                        {/* Frameworks */}
                        {phase.frameworks && phase.frameworks.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                                <div className="flex items-center gap-1.5 text-xs font-bold text-purple-600 bg-purple-50 px-2 py-1 rounded border border-purple-100">
                                    <Bookmark size={14} /> Frameworks:
                                </div>
                                {phase.frameworks.map((fw, idx) => (
                                    <div key={idx} className="text-xs text-purple-700 bg-white border border-purple-200 px-2 py-1 rounded font-medium">
                                        {fw}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Mapped KPIs Display */}
                    {kpis && kpis.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-1">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded border border-emerald-100">
                                <BarChart3 size={14} /> KPI:
                            </div>
                            {kpis.map((kpi, idx) => (
                                <div key={idx} className="text-xs text-emerald-800 bg-white border border-emerald-200 px-2 py-1 rounded flex items-center gap-1 shadow-sm" title={`${kpi.type} - ${kpi.level}`}>
                                    <span className="font-semibold">{kpi.metric}:</span> {kpi.target}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>

        {isOpen && (
            <div className="p-4 space-y-6 bg-white">
                {filteredTasks.map((task) => (
                    <TaskItem key={task.id} task={task} isEditing={isEditing} onUpdateUnit={onUpdateUnit} />
                ))}
            </div>
        )}
      </div>
    </div>
  );
};

const TaskItem: React.FC<{ 
    task: Task;
    isEditing: boolean;
    onUpdateUnit: (unit: WorkUnit) => void;
}> = ({ task, isEditing, onUpdateUnit }) => {
    return (
        <div className="ml-2 md:ml-8 border-l-2 border-indigo-100 pl-4 md:pl-6 py-2">
            <div className="flex items-center gap-2 mb-3">
                <span className="text-xs font-mono font-bold text-slate-400">{task.wbsId}</span>
                <h4 className="text-md font-semibold text-slate-700">{task.title}</h4>
            </div>
            
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mt-3">
                {task.workUnits.map((unit) => (
                    <WorkUnitCard 
                        key={unit.id} 
                        unit={unit} 
                        isEditing={isEditing}
                        onUpdate={onUpdateUnit}
                    />
                ))}
            </div>
        </div>
    );
}
