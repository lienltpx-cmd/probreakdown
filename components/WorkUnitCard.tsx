
import React, { useState } from 'react';
import { WorkUnit } from '../types';
import { CheckCircle2, User, Clock, Box, ListChecks, Wrench, AlertCircle, Minus, ArrowDown, GitCommit, ShieldAlert, FileText, Users, Timer, Zap } from 'lucide-react';

interface WorkUnitCardProps {
  unit: WorkUnit;
  isEditing?: boolean;
  onUpdate?: (unit: WorkUnit) => void;
}

export const WorkUnitCard: React.FC<WorkUnitCardProps> = ({ unit, isEditing = false, onUpdate }) => {
  const [showRisk, setShowRisk] = useState(false);

  const handleChange = (field: keyof WorkUnit, value: any) => {
      if (onUpdate) {
          onUpdate({ ...unit, [field]: value });
      }
  };

  const handleRaciChange = (field: 'responsible' | 'accountable', value: string) => {
      if (onUpdate) {
          onUpdate({
              ...unit,
              raci: {
                  responsible: field === 'responsible' ? value : (unit.raci?.responsible || ''),
                  accountable: field === 'accountable' ? value : (unit.raci?.accountable || ''),
                  consulted: unit.raci?.consulted,
                  informed: unit.raci?.informed
              }
          });
      }
  };

  const getPriorityColor = (priority?: string) => {
    switch (priority) {
      case 'High':
        return 'bg-red-50 text-red-700 border-red-100';
      case 'Medium':
        return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'Low':
        return 'bg-blue-50 text-blue-700 border-blue-100';
      default:
        return 'bg-slate-50 text-slate-600 border-slate-200';
    }
  };

  const getPriorityIcon = (priority?: string) => {
    switch (priority) {
      case 'High':
        return <AlertCircle size={10} className="mr-1" />;
      case 'Medium':
        return <Minus size={10} className="mr-1" />;
      case 'Low':
        return <ArrowDown size={10} className="mr-1" />;
      default:
        return null;
    }
  };

  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-4 hover:shadow-md transition-shadow duration-200 group h-full flex flex-col relative overflow-hidden">
      {/* Top border highlight based on priority */}
      {unit.priority === 'High' && <div className="absolute top-0 left-0 right-0 h-0.5 bg-red-400"></div>}
      
      <div className="flex items-start gap-3 mb-2">
        <div className="mt-1 shrink-0 flex flex-col items-center gap-1">
          <Box size={18} className="text-indigo-600 group-hover:text-indigo-700" />
          <span className="text-[10px] font-mono font-bold text-slate-400 bg-slate-100 px-1 rounded">
             {unit.wbsId}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start gap-2 mb-1">
            {isEditing ? (
                <input 
                    type="text" 
                    value={unit.action} 
                    onChange={(e) => handleChange('action', e.target.value)}
                    className="flex-1 text-sm font-bold text-slate-800 border-b border-indigo-200 bg-indigo-50/20 focus:outline-none focus:border-indigo-500 px-1 py-0.5 rounded-sm"
                    placeholder="Action Title"
                />
            ) : (
                <h5 className="text-sm font-bold text-slate-800 leading-tight">
                    {unit.action}
                </h5>
            )}
            
            <div className="flex flex-col items-end gap-1">
                {isEditing ? (
                    <select 
                        value={unit.priority} 
                        onChange={(e) => handleChange('priority', e.target.value)}
                        className="text-[10px] border border-slate-200 rounded px-1 py-0.5 bg-white"
                    >
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                    </select>
                ) : (
                    unit.priority && (
                    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${getPriorityColor(unit.priority)}`}>
                        {getPriorityIcon(unit.priority)}
                        {unit.priority}
                    </span>
                    )
                )}
            </div>
          </div>

           {/* SLA Badge */}
           {unit.sla && !isEditing && (
             <div className="inline-flex items-center gap-1 mb-2 text-[10px] font-medium text-purple-700 bg-purple-50 border border-purple-100 px-1.5 py-0.5 rounded">
                <Timer size={10} /> SLA: {unit.sla}
             </div>
           )}
           {isEditing && (
             <div className="flex items-center gap-1 mb-2">
                 <Timer size={12} className="text-purple-600" />
                 <input 
                    type="text"
                    value={unit.sla || ''}
                    onChange={(e) => handleChange('sla', e.target.value)}
                    className="text-[10px] border-b border-purple-200 w-full bg-purple-50/20 px-1 focus:outline-none"
                    placeholder="SLA (e.g. 2 hours)"
                 />
             </div>
           )}
           
           <div className="flex flex-col gap-1.5 mb-2">
               <div className="flex items-start gap-2 text-xs text-slate-600">
                  <CheckCircle2 size={14} className="mt-0.5 text-emerald-500 shrink-0" />
                  {isEditing ? (
                      <textarea 
                        value={unit.output}
                        onChange={(e) => handleChange('output', e.target.value)}
                        className="w-full bg-emerald-50 text-emerald-900 px-1.5 py-0.5 rounded text-xs border border-emerald-100 focus:outline-none focus:border-emerald-300 resize-none"
                        rows={2}
                      />
                  ) : (
                      <span className="bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded break-words font-medium">
                        Output: {unit.output}
                      </span>
                  )}
               </div>
               
               {/* Template Link Mockup */}
               {(unit.template || isEditing) && (
                   <div className="flex items-center gap-2 text-xs text-blue-600 ml-6">
                       <FileText size={12} />
                       {isEditing ? (
                           <input 
                             type="text" 
                             value={unit.template || ''} 
                             onChange={(e) => handleChange('template', e.target.value)}
                             placeholder="Template Name..."
                             className="border-b border-blue-200 bg-transparent text-xs w-full focus:outline-none"
                           />
                       ) : (
                           <span className="cursor-pointer hover:underline decoration-blue-300">Template: {unit.template}</span>
                       )}
                   </div>
               )}
           </div>
           
           {/* Dependencies Info */}
           {(unit.dependencies && unit.dependencies.length > 0) || isEditing ? (
              <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mb-2">
                <GitCommit size={12} className="text-slate-400 rotate-90" />
                <span>Pred:</span>
                {isEditing ? (
                    <input 
                        type="text" 
                        value={unit.dependencies ? unit.dependencies.join(', ') : ''}
                        onChange={(e) => handleChange('dependencies', e.target.value.split(',').map(s => s.trim()))}
                        className="flex-1 border-b border-slate-200 text-[10px] focus:outline-none"
                        placeholder="WBS IDs (1.1, 1.2)..."
                    />
                ) : (
                    <div className="flex gap-1">
                        {unit.dependencies?.map(dep => (
                            <span key={dep} className="bg-slate-100 border border-slate-200 px-1 rounded font-mono text-slate-600">
                                {dep}
                            </span>
                        ))}
                    </div>
                )}
              </div>
           ) : null}

           {/* Tools Badges */}
           {(unit.tools && unit.tools.length > 0) || isEditing ? (
             <div className="flex flex-wrap gap-1 mb-2">
               {isEditing ? (
                   <input 
                     type="text"
                     value={unit.tools ? unit.tools.join(', ') : ''}
                     onChange={(e) => handleChange('tools', e.target.value.split(',').map(s => s.trim()))}
                     className="w-full text-[10px] border border-slate-200 rounded px-1 py-0.5"
                     placeholder="Tools (Jira, Figma)..."
                   />
               ) : (
                   unit.tools?.map((tool, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                    <Zap size={10} className="text-amber-500 fill-amber-500" />
                    {tool}
                    </span>
                ))
               )}
             </div>
           ) : null}
        </div>
      </div>
      
      {/* Sub-steps Checklist */}
      {(unit.substeps && unit.substeps.length > 0) && (
        <div className="flex-1 mb-3 bg-slate-50/50 rounded-md p-2.5 border border-slate-100">
           <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <ListChecks size={12} />
                    <span>Checklist</span>
                </div>
           </div>
           <ul className="space-y-1.5">
             {unit.substeps.map((step, idx) => (
               <li key={idx} className="text-xs text-slate-600 flex items-start gap-2 pl-0.5 group/item">
                 <input type="checkbox" className="mt-0.5 h-3 w-3 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 pointer-events-none" checked readOnly />
                 <span className="leading-snug">{step}</span>
               </li>
             ))}
           </ul>
        </div>
      )}

      {/* RACI Mini View */}
      {(unit.raci || isEditing) && (
          <div className="mb-3 px-2 py-1.5 bg-slate-50 border border-slate-100 rounded text-[10px] flex items-center gap-3 text-slate-500">
              {isEditing ? (
                  <>
                    <div className="flex items-center gap-1 flex-1">
                        <span className="font-bold">R:</span>
                        <input 
                            type="text" 
                            value={unit.raci?.responsible || unit.role} 
                            onChange={(e) => handleRaciChange('responsible', e.target.value)}
                            className="bg-white border border-slate-200 rounded px-1 w-full"
                        />
                    </div>
                     <div className="flex items-center gap-1 flex-1">
                        <span className="font-bold">A:</span>
                        <input 
                            type="text" 
                            value={unit.raci?.accountable || ''} 
                            onChange={(e) => handleRaciChange('accountable', e.target.value)}
                            className="bg-white border border-slate-200 rounded px-1 w-full"
                        />
                    </div>
                  </>
              ) : (
                  <>
                    <span className="font-bold flex items-center gap-1" title="Responsible (Người làm)"><User size={10}/> R: <span className="font-normal text-slate-700">{unit.raci?.responsible || unit.role}</span></span>
                    <span className="font-bold flex items-center gap-1" title="Accountable (Người chịu trách nhiệm)"><Users size={10}/> A: <span className="font-normal text-slate-700">{unit.raci?.accountable}</span></span>
                  </>
              )}
          </div>
      )}

      {/* Footer Info */}
      <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100 mt-auto flex-wrap gap-2">
        <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-md" title="Estimated Duration">
                <Clock size={14} className="text-slate-400" />
                {isEditing ? (
                    <input 
                        type="text" 
                        value={unit.estimatedDuration}
                        onChange={(e) => handleChange('estimatedDuration', e.target.value)}
                        className="bg-white border-b border-slate-300 w-16 text-center focus:outline-none font-medium"
                    />
                ) : (
                    <span className="font-medium">{unit.estimatedDuration}</span>
                )}
            </div>
        </div>

        {/* Risk Warning Toggle */}
        {(unit.risk || isEditing) && (
            <button 
                onClick={() => setShowRisk(!showRisk)}
                className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold transition-colors ${showRisk ? 'bg-orange-100 text-orange-700' : 'bg-orange-50 text-orange-600 hover:bg-orange-100'}`}
            >
                <ShieldAlert size={12} />
                {showRisk ? (isEditing ? 'Risk Info' : 'Hide Risk') : 'View Risk'}
            </button>
        )}
      </div>

      {/* Risk Expansion Panel */}
      {showRisk && (unit.risk || isEditing) && (
          <div className="mt-3 p-2 bg-orange-50 rounded border border-orange-100 text-xs animate-fade-in">
              <div className="font-bold text-orange-800 mb-1">⚠️ Risk:</div>
              {isEditing ? (
                  <textarea 
                    value={unit.risk || ''}
                    onChange={(e) => handleChange('risk', e.target.value)}
                    className="w-full text-orange-700 mb-2 bg-white border border-orange-200 rounded p-1 resize-none"
                    placeholder="Describe risk..."
                    rows={2}
                  />
              ) : (
                  <p className="text-orange-700 mb-2">{unit.risk}</p>
              )}
              
              {(unit.mitigation || isEditing) && (
                  <>
                    <div className="font-bold text-emerald-700 mb-1">🛡 Mitigation / Fallback:</div>
                    {isEditing ? (
                         <textarea 
                            value={unit.mitigation || ''}
                            onChange={(e) => handleChange('mitigation', e.target.value)}
                            className="w-full text-emerald-800 bg-white border border-emerald-200 rounded p-1 resize-none"
                            placeholder="Mitigation plan..."
                            rows={2}
                         />
                    ) : (
                        <p className="text-emerald-800">{unit.mitigation}</p>
                    )}
                  </>
              )}
          </div>
      )}
    </div>
  );
};
