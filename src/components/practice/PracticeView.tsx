import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../../auth/AuthProvider'
import { songs, type Song } from '../../data/songs'
import { useLocale } from '../../i18n/locale'
import { deleteCreateProject, listCreateProjects, type SavedProjectSummary } from '../../lib/createProjects'
import { DeleteProjectDialog, ProjectMenu } from './ProjectMenu'
import { SongCard } from './SongCard'
import { SongDetail } from './SongDetail'

export function PracticeView() {
  const { locale, t } = useLocale()
  const { user } = useAuth()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [saved, setSaved] = useState<SavedProjectSummary[]>([])
  const [savedReadyFor, setSavedReadyFor] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SavedProjectSummary | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const selected = songs.find((song) => song.id === selectedId && song.available && song.project)
  const loadingSaved = Boolean(user) && savedReadyFor !== user?.id

  useEffect(() => {
    if (!user) return

    let cancelled = false
    void listCreateProjects().then((rows) => {
      if (cancelled) return
      setSaved(rows)
      setSavedReadyFor(user.id)
    })
    return () => {
      cancelled = true
    }
  }, [user])

  const visibleSaved = user ? saved : []

  async function confirmDelete() {
    if (!deleteTarget || deleting) return
    const projectId = deleteTarget.id
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteCreateProject(projectId)
      setSaved((rows) => rows.filter((row) => row.id !== projectId))
      setDeleteTarget(null)
    } catch {
      setDeleteError(t.deleteFailed)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      {selected?.project ? (
        <div className="animate-fade-in">
          <SongDetail
            project={selected.project}
            description={selected.longDescription}
            songKey={selected.key}
            onBack={() => setSelectedId(null)}
          />
        </div>
      ) : (
        <div className="animate-fade-in">
          <header className="mb-6 md:mb-8">
            <h1 className="font-display text-3xl leading-none font-semibold tracking-tight text-ink sm:text-4xl">
              {t.songs}
            </h1>
          </header>

          <section className="mb-6" aria-busy={loadingSaved}>
            <h2 className="mb-3 text-xs font-medium tracking-[0.18em] text-clay uppercase">{t.yourSongs}</h2>
            {loadingSaved && <p className="sr-only">{t.loadingSongs}</p>}
            <ul className="flex flex-col gap-2">
              <li>
                <Link
                  to="/projects/create"
                  className="flex items-center justify-between rounded-lg border border-dashed border-clay/40 bg-sand px-4 py-3.5 text-ink transition-colors hover:border-clay/70 hover:bg-paper sm:px-5"
                >
                  <span className="font-display text-lg leading-tight font-semibold">{t.createNew}</span>
                  <span aria-hidden="true" className="text-lg leading-none text-clay">
                    +
                  </span>
                </Link>
              </li>
              {loadingSaved ? (
                <SavedTracksSkeleton />
              ) : (
                visibleSaved.map((project) => (
                  <li key={project.id}>
                    <div className="flex items-center gap-2 rounded-lg border border-line/70 bg-paper py-2 pr-2 pl-4 text-ink transition-colors hover:border-ink/20 sm:pr-2.5 sm:pl-5">
                      <Link to={`/projects/${project.id}`} className="flex min-w-0 flex-1 items-center py-1.5">
                        <span className="truncate font-display text-lg leading-tight font-semibold">{project.title}</span>
                      </Link>
                      <ProjectMenu
                        label={`${t.projectMenu} ${project.title}`}
                        deleteLabel={t.deleteProject}
                        disabled={deleting}
                        onDelete={() => {
                          setDeleteError(null)
                          setDeleteTarget(project)
                        }}
                      />
                    </div>
                  </li>
                ))
              )}
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-xs font-medium tracking-[0.18em] text-clay uppercase">{t.readySongs}</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
              {songs.map((song) => (
                <SongCard key={`${song.id}-${locale}`} song={song} onSelect={(next: Song) => setSelectedId(next.id)} />
              ))}
            </div>
          </section>
        </div>
      )}
      {deleteTarget && (
        <DeleteProjectDialog
          title={t.deleteProjectTitle}
          body={t.deleteProjectBody}
          cancelLabel={t.saveCancel}
          deleteLabel={deleting ? t.deletingProject : t.deleteProject}
          deleting={deleting}
          error={deleteError}
          onCancel={() => {
            if (deleting) return
            setDeleteTarget(null)
            setDeleteError(null)
          }}
          onDelete={() => void confirmDelete()}
        />
      )}
    </div>
  )
}

function SavedTracksSkeleton() {
  return (
    <>
      <li className="flex items-center justify-between rounded-lg border border-line/70 bg-paper py-2 pr-2 pl-4 sm:pr-2.5 sm:pl-5">
        <span className="h-6 w-40 animate-skeleton rounded-md bg-line/70" />
        <span className="size-9 animate-skeleton rounded-full bg-line/50" />
      </li>
      <li className="flex items-center justify-between rounded-lg border border-line/70 bg-paper py-2 pr-2 pl-4 sm:pr-2.5 sm:pl-5">
        <span className="h-6 w-52 animate-skeleton rounded-md bg-line/60" />
        <span className="size-9 animate-skeleton rounded-full bg-line/50" />
      </li>
    </>
  )
}
