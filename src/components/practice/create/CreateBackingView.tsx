import { Link } from 'react-router'
import { useLocale } from '../../../i18n/locale'
import { BackIcon } from '../../icons'
import { DeleteProjectDialog } from '../ProjectMenu'
import { CreateHeader } from './CreateHeader'
import { CreateSkeleton } from './CreateSkeleton'
import { CreateTimeline } from './CreateTimeline'
import { BlockingSave, LeaveWarning, ProjectLimitDialog, SaveTitleDialog } from './CreateDialogs'
import { ProjectNotes } from './ProjectNotes'
import { RecordCard } from './RecordCard'
import { useCreateSession } from './hooks/useCreateSession'

export function CreateBackingView() {
  const { t } = useLocale()
  const session = useCreateSession()

  return (
    <div className="animate-fade-in">
      {session.saveNotice && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-40 flex justify-center px-5 md:bottom-6" role="status" aria-live="polite">
          <p className="animate-fade-in rounded-full border border-line/70 bg-paper px-4 py-2 text-sm text-ink shadow-sm">
            {session.saveNotice}
          </p>
        </div>
      )}
      <Link
        to="/practice"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink/70 transition-colors hover:text-ink"
      >
        <BackIcon />
        {t.allSongs}
      </Link>

      {session.loadingProject ? (
        <CreateSkeleton label={t.loadingProject} />
      ) : (
        <>
          <CreateHeader
            projectTitle={session.projectTitle}
            saving={session.saving}
            deleting={session.deleting}
            exportDisabled={session.tracks.length === 0 || session.tracks.every((track) => track.muted)}
            onRename={session.renameProject}
            onExport={() => void session.exportMix()}
            onDelete={() => {
              session.setDeleteError(null)
              session.setDeleteOpen(true)
            }}
          />

          {session.loadError && (
            <p className="mb-4 text-sm text-clay" role="alert">
              {session.loadError}
            </p>
          )}
          {session.deleteError && (
            <p className="mb-4 text-sm text-clay" role="alert">
              {session.deleteError}
            </p>
          )}

          <RecordCard
            phase={session.phase}
            error={session.error}
            duration={session.duration}
            start={session.start}
            end={session.end}
            playing={session.playing}
            reviewLoop={session.reviewLoop}
            playhead={session.playhead}
            peaks={session.peaks}
            peaksRef={session.peaksRef}
            onLivePeaksRef={session.onLivePeaksRef}
            durationRef={session.durationRef}
            startRatio={session.startRatio}
            endRatio={session.endRatio}
            shownTime={session.shownTime}
            shownTotal={session.shownTotal}
            overdubIdle={session.overdubIdle}
            mutedArmed={session.mutedArmed}
            idleAction={session.idleAction}
            idleHint={session.idleHint}
            trackCount={session.tracks.length}
            recordMuted={session.recordMuted}
            recordMenuOpen={session.recordMenuOpen}
            errorMessage={session.recordErrorMessage}
            onStartRecording={(monitor) => void session.startRecording(monitor)}
            onStopRecording={session.stopRecording}
            onSeekReview={(time) => void session.seekReview(time)}
            onTogglePlay={() => void session.togglePlay()}
            onToggleReviewLoop={() => session.setReviewLoop((current) => !current)}
            onDiscard={session.discardTake}
            onKeep={session.keepTake}
            onMoveHandle={session.moveHandle}
            onBeginTrim={session.beginReviewTrim}
            onToggleRecordMenu={() => session.setRecordMenuOpen((open) => !open)}
            onCloseRecordMenu={() => session.setRecordMenuOpen(false)}
            onToggleRecordMuted={session.toggleRecordMuted}
          />

          <CreateTimeline
            phase={session.phase}
            tracks={session.tracks}
            playingAll={session.playingAll}
            mixLoop={session.mixLoop}
            historyLength={session.historyLength}
            saving={session.saving}
            deleting={session.deleting}
            loadingProject={session.loadingProject}
            mixTimeline={session.mixTimeline}
            mixTime={session.mixTime}
            playingTrackId={session.playingTrackId}
            editingTrackId={session.editingTrackId}
            editStart={session.editStart}
            editEnd={session.editEnd}
            trackMenuId={session.trackMenuId}
            addSlotTrackId={session.addSlotTrackId}
            saveError={session.saveError}
            onTogglePlayAll={() => void session.togglePlayAll()}
            onGoToStart={() => void session.goToStart()}
            onToggleLoop={() => session.setMixLoop((current) => !current)}
            onRevert={session.revertLast}
            onSave={() => void session.onSave()}
            onSeek={(time) => void session.seekMix(time)}
            onTrim={session.moveTrackHandle}
            onRename={(trackId, next) => session.updateTrack(trackId, { name: next })}
            onToggleTrackLoop={session.toggleTrackLoop}
            onCancelEdit={session.cancelTrackEdit}
            onConfirmEdit={session.confirmTrackEdit}
            onToggleMenu={(trackId) => {
              session.setAddSlotTrackId(null)
              session.setTrackMenuId((current) => (current === trackId ? null : trackId))
            }}
            onEdit={session.startTrackEdit}
            onDeleteTrack={(trackId) => void session.deleteTrack(trackId)}
            onTogglePlay={(track) => void session.toggleTrackPlay(track)}
            onToggleMute={session.toggleTrackMute}
            onVolume={(trackId, volume) => session.updateTrack(trackId, { volume })}
            onFillSlot={(trackId, index) => session.setTrackSlotFilled(trackId, index, true)}
            onEmptySlot={(trackId, index) => session.setTrackSlotFilled(trackId, index, false)}
            onRemoveSlot={session.removeTrackSlot}
            onOpenAddSlot={(trackId) => {
              session.setTrackMenuId(null)
              session.setAddSlotTrackId(trackId)
            }}
            onAddCopy={(trackId) => session.appendTrackSlot(trackId, true)}
            onAddEmpty={(trackId) => session.appendTrackSlot(trackId, false)}
          />

          <ProjectNotes
            notesReady={session.notesReady}
            notesOpen={session.notesOpen}
            notesEditing={session.notesEditing}
            notesDraft={session.notesDraft}
            projectNotes={session.projectNotes}
            saving={session.saving}
            deleting={session.deleting}
            onToggle={() => session.setNotesOpen((open) => !open)}
            onDraftChange={session.setNotesDraft}
            onStartEdit={session.startNotesEdit}
            onCancel={session.cancelNotesEdit}
            onSave={() => void session.saveNotesEdit()}
          />
        </>
      )}

      {session.blocker.state === 'blocked' && (
        <LeaveWarning
          title={t.leaveTitle}
          body={t.leaveBody}
          stayLabel={t.leaveStay}
          leaveLabel={t.leaveLeave}
          onStay={session.stayOnPage}
          onLeave={session.leavePage}
        />
      )}

      {session.blockingSave && <BlockingSave label={t.savingProject} />}

      {session.limitOpen && (
        <ProjectLimitDialog
          title={t.projectLimitTitle}
          body={t.projectLimitBody}
          closeLabel={t.projectLimitClose}
          upgradeLabel={t.projectLimitUpgrade}
          noPlansLabel={t.projectLimitNoPlans}
          onClose={() => session.setLimitOpen(false)}
        />
      )}

      {session.titleOpen && (
        <SaveTitleDialog
          title={t.saveTitle}
          value={session.titleDraft}
          placeholder={t.saveTitlePlaceholder}
          cancelLabel={t.saveCancel}
          saveLabel={t.saveProject}
          onChange={session.setTitleDraft}
          onCancel={() => session.setTitleOpen(false)}
          onSave={session.confirmSaveTitle}
        />
      )}

      {session.deleteOpen && (
        <DeleteProjectDialog
          title={t.deleteProjectTitle}
          body={t.deleteProjectBody}
          cancelLabel={t.saveCancel}
          deleteLabel={session.deleting ? t.deletingProject : t.deleteProject}
          deleting={session.deleting}
          onCancel={() => {
            if (session.deleting) return
            session.setDeleteOpen(false)
          }}
          onDelete={() => void session.confirmDeleteProject()}
        />
      )}
    </div>
  )
}
