'use client';

import { useState } from 'react';
import Sidebar from '../ui/workspace/Sidebar';
import Interview from '../ui/panels/Interview';
import Brief from '../ui/panels/Brief';
import Outline from '../ui/panels/Outline';
import SlidePlan from '../ui/panels/SlidePlan';
import SlidePreview from '../ui/panels/SlidePreview';
import Export from '../ui/panels/Export';
import ActivityLog from '../ui/workspace/ActivityLog';
import Welcome from '../ui/workspace/Welcome';
import { useWorkflow } from '../workflow/useWorkflow';

export default function Home() {
  const workflow = useWorkflow();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  if (workflow.showWelcome) {
    return (
      <>
        <Welcome isImporting={workflow.isImporting} onStartNew={workflow.handleStartNew} onImport={workflow.handleImportClick} />
        <input
          ref={workflow.importInputRef}
          type="file"
          accept=".pptagent.json,.json,application/json"
          className="hidden"
          onChange={workflow.handleImportFile}
        />
      </>
    );
  }

  return (
    <div className="flex h-screen bg-[#f7f9fc] text-slate-800">
      <Sidebar
        currentStage={workflow.stage}
        activePanel={workflow.activePanel}
        collapsed={sidebarCollapsed}
        onToggleCollapsed={() => setSidebarCollapsed((prev) => !prev)}
        onStageClick={workflow.handleStageClick}
        hasBrief={!!workflow.brief}
        hasOutline={!!workflow.outline}
        hasPlanning={!!workflow.planning}
        hasRender={workflow.renderedPages.length > 0}
      />

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <div className={workflow.activePanel === 'interview' ? 'flex h-full flex-col' : 'hidden'}>
            <Interview messages={workflow.messages} isLoading={workflow.isLoading} onSend={workflow.handleSend} />
          </div>

          <div className={workflow.activePanel === 'brief' ? 'h-full overflow-y-auto p-6' : 'hidden'}>
            <Brief
              brief={workflow.brief}
              isLoading={workflow.isLoading}
              onConfirm={workflow.handleConfirmBrief}
              onRefine={workflow.handleRefineBrief}
              onGoBack={() => workflow.setActivePanel('interview')}
            />
          </div>

          <div className={workflow.activePanel === 'outline' ? 'h-full overflow-y-auto p-6' : 'hidden'}>
            <Outline
              outline={workflow.outline}
              isLoading={workflow.isLoading}
              onGenerate={workflow.handleGenerateOutline}
              onRefine={workflow.handleRefineOutline}
              onConfirm={workflow.handleConfirmOutline}
              onGoBack={() => workflow.setActivePanel('brief')}
            />
          </div>

          <div className={workflow.activePanel === 'planning' ? 'h-full overflow-y-auto p-6' : 'hidden'}>
            <SlidePlan
              planning={workflow.planning}
              isLoading={workflow.isLoading}
              onGenerate={workflow.handleGeneratePlanning}
              onRefinePage={workflow.handleRefinePlanningPage}
              onRefineAll={workflow.handleRefinePlanningAll}
              onConfirm={workflow.handleRenderPages}
              onGoBack={() => workflow.setActivePanel('outline')}
            />
          </div>

          <div className={workflow.activePanel === 'render' ? 'h-full overflow-y-auto p-6' : 'hidden'}>
            <SlidePreview
              pages={workflow.renderedPages}
              isLoading={workflow.isLoading}
              sessionId={workflow.sessionId}
              onPagesUpdate={workflow.setRenderedPages}
              onLog={workflow.addLog}
              onConfirm={workflow.confirmPreview}
              onGoBack={() => workflow.setActivePanel('planning')}
            />
          </div>

          <div className={workflow.activePanel === 'export' ? 'h-full overflow-y-auto p-6' : 'hidden'}>
            <Export
              isExporting={workflow.isExporting}
              canExportSession={!!workflow.sessionId}
              onExportHtml={workflow.downloadHtml}
              onExportPdf={workflow.downloadPdf}
              onExportPptx={workflow.downloadPptx}
              onExportSession={workflow.downloadSession}
              onGoBack={() => workflow.setActivePanel('render')}
            />
          </div>
        </div>
      </main>

      <ActivityLog logs={workflow.logs} />
    </div>
  );
}
