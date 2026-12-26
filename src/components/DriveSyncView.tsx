import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  CloudUpload,
  Download,
  ExternalLink,
  FolderOpen,
  HardDrive,
  Loader2,
  LogOut,
  PlayCircle,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  DriveFileEntry,
  ExamCategoryId,
  McqQuestion,
  OpenMcqSource,
  UniformMcqBatchPayload,
} from '../types/portal';
import {
  convertOpenTdbToUniformQuestions,
  createLiveUniformBatchPayload,
  parseUniformBatchFile,
  serializeUniformBatchToCsv,
  type OpenTdbItem,
} from '../utils/uniformBatch';
import {
  deleteDriveFile,
  downloadDriveFileText,
  DriveAuthExpiredError,
  findOrCreateDriveFolder,
  listDriveFolderFiles,
  upsertDriveFile,
  type DriveFolderInfo,
} from '../utils/googleDrive';
import {
  buildHuggingFaceRowsUrl,
  createBulkImportedBatchPayload,
  getCategoryDriveFolderName,
  LIVE_OPEN_DATASET_STREAMS,
  normalizeHuggingFaceRowsToMcqs,
} from '../utils/openDatasetImporter';
import { GoogleSignInButton } from './GoogleSignInButton';

interface OpenTdbPreset {
  id: number;
  label: string;
  slug: string;
  categoryId: ExamCategoryId;
  targetExams: string[];
}

const OPEN_TDB_PRESETS: OpenTdbPreset[] = [
  {
    id: 17,
    label: 'Science & Nature',
    slug: 'science-nature',
    categoryId: 'ssc-railways',
    targetExams: ['RRB NTPC', 'SSC CGL Science', 'CDS', 'State PSC'],
  },
  {
    id: 18,
    label: 'Computers & IT',
    slug: 'computers-it',
    categoryId: 'gate',
    targetExams: ['SSC CGL Tier-2', 'IBPS Computer', 'GATE CS Basics'],
  },
  {
    id: 19,
    label: 'Mathematics',
    slug: 'mathematics',
    categoryId: 'engineering',
    targetExams: ['JEE Basics', 'SSC Quant', 'NDA Maths', 'CSAT'],
  },
  {
    id: 22,
    label: 'Geography',
    slug: 'geography',
    categoryId: 'civil-services',
    targetExams: ['UPSC Prelims', 'State PSC', 'CDS', 'SSC GK'],
  },
  {
    id: 23,
    label: 'History',
    slug: 'history',
    categoryId: 'civil-services',
    targetExams: ['UPSC Prelims', 'State PSC', 'CDS', 'RRB GK'],
  },
  {
    id: 9,
    label: 'General Knowledge',
    slug: 'general-knowledge',
    categoryId: 'ssc-railways',
    targetExams: ['SSC CHSL', 'RRB Group D', 'Banking Static GK', 'CUET'],
  },
];

const BATCH_SIZE_OPTIONS = [15, 25, 50] as const;

interface DriveSyncViewProps {
  isCheckingAuth: boolean;
  needsAuth: boolean;
  isSigningIn: boolean;
  authNotice: string | null;
  rememberedEmail: string | null;
  user: User | null;
  accessToken: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onAuthExpired: (message: string) => void;
  batches: UniformMcqBatchPayload[];
  openSources: OpenMcqSource[];
  onLoadDriveQuestions: (batchTitle: string, questions: McqQuestion[]) => void;
  onAddLiveBatch: (batch: UniformMcqBatchPayload, questions: McqQuestion[]) => void;
  onLaunchBatchTest: (batch: UniformMcqBatchPayload) => void;
}

type PendingDriveAction =
  | { type: 'save-single'; batch: UniformMcqBatchPayload; format: 'json' | 'csv'; existing?: DriveFileEntry }
  | { type: 'save-all'; batches: UniformMcqBatchPayload[] }
  | { type: 'delete-file'; file: DriveFileEntry };

export function DriveSyncView({
  isCheckingAuth,
  needsAuth,
  isSigningIn,
  authNotice,
  rememberedEmail,
  user,
  accessToken,
  onSignIn,
  onSignOut,
  onAuthExpired,
  batches,
  openSources,
  onLoadDriveQuestions,
  onAddLiveBatch,
  onLaunchBatchTest,
}: DriveSyncViewProps) {
  const [folderName, setFolderName] = useState('ClassTurn MCQ Bank — All India');
  const [folderInfo, setFolderInfo] = useState<DriveFolderInfo | null>(null);
  const [driveFiles, setDriveFiles] = useState<DriveFileEntry[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgressText, setSyncProgressText] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingDriveAction | null>(null);
  const [isFetchingOpenTdb, setIsFetchingOpenTdb] = useState(false);
  const [selectedOpenTdbCategoryId, setSelectedOpenTdbCategoryId] = useState<number>(17);
  const [selectedOpenTdbCount, setSelectedOpenTdbCount] = useState<number>(15);
  const [selectedHfStreamId, setSelectedHfStreamId] = useState<string>(LIVE_OPEN_DATASET_STREAMS[0].id);
  const [hfBatchSize, setHfBatchSize] = useState<number>(50);
  const [hfOffsetsByStream, setHfOffsetsByStream] = useState<Record<string, number>>({});
  const [isFetchingHfBatch, setIsFetchingHfBatch] = useState(false);
  const [organizeByCategoryFolder, setOrganizeByCategoryFolder] = useState<boolean>(true);
  const [showSchemaPreview, setShowSchemaPreview] = useState(false);

  const totalUniformMcqs = useMemo(
    () => batches.reduce((sum, b) => sum + b.questionCount, 0),
    [batches]
  );

  const handleDriveError = useCallback(
    (err: unknown) => {
      if (err instanceof DriveAuthExpiredError) {
        onAuthExpired(err.message);
        return;
      }
      setErrorMessage(err instanceof Error ? err.message : 'Google Drive operation failed.');
    },
    [onAuthExpired]
  );

  const refreshFolderAndFiles = useCallback(
    async (targetFolderName?: string) => {
      if (!accessToken) return;
      setIsLoadingFiles(true);
      setErrorMessage(null);
      try {
        const folder = await findOrCreateDriveFolder(accessToken, targetFolderName ?? folderName);
        setFolderInfo(folder);
        const files = await listDriveFolderFiles(accessToken, folder.id);
        setDriveFiles(files);
      } catch (err) {
        handleDriveError(err);
      } finally {
        setIsLoadingFiles(false);
      }
    },
    [accessToken, folderName, handleDriveError]
  );

  useEffect(() => {
    if (!needsAuth && accessToken) {
      refreshFolderAndFiles();
    } else {
      setFolderInfo(null);
      setDriveFiles([]);
    }
  }, [needsAuth, accessToken, refreshFolderAndFiles]);

  const executeConfirmedDriveAction = async () => {
    if (!pendingAction || !accessToken) return;
    const action = pendingAction;
    setPendingAction(null);
    setIsSyncing(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const folder = folderInfo ?? (await findOrCreateDriveFolder(accessToken, folderName));
      setFolderInfo(folder);

      if (action.type === 'save-single') {
        const isCsv = action.format === 'csv';
        const fileName = isCsv
          ? action.batch.fileName.replace(/\.json$/i, '.csv')
          : action.batch.fileName;
        const mimeType = isCsv ? 'text/csv' : 'application/json';
        const content = isCsv
          ? serializeUniformBatchToCsv(action.batch)
          : JSON.stringify(action.batch, null, 2);

        let targetFolder = folder;
        let existingId = action.existing?.id;
        if (organizeByCategoryFolder) {
          const subName = getCategoryDriveFolderName(action.batch.categoryId);
          setSyncProgressText(`Opening category folder ${subName}...`);
          targetFolder = await findOrCreateDriveFolder(accessToken, subName, folder.id);
          const subFiles = await listDriveFolderFiles(accessToken, targetFolder.id);
          existingId = subFiles.find((f) => f.name === fileName)?.id;
        }

        setSyncProgressText(`Uploading ${fileName}...`);
        await upsertDriveFile(accessToken, {
          folderId: targetFolder.id,
          fileName,
          mimeType,
          content,
          existingFileId: existingId,
        });
        setStatusMessage(
          `${existingId ? 'Updated' : 'Saved'} "${fileName}" (${action.batch.questionCount} uniform MCQs) in Google Drive folder "${
            organizeByCategoryFolder ? `${folder.name} / ${targetFolder.name}` : folder.name
          }".`
        );
      } else if (action.type === 'save-all') {
        const currentFiles = await listDriveFolderFiles(accessToken, folder.id);
        const byName = new Map(currentFiles.map((f) => [f.name, f]));

        // Save Master Open Sources Commercial License Index in root folder
        const indexFileName = '00_Master_Commercial_Free_MCQ_Sources.json';
        setSyncProgressText(`Uploading ${indexFileName}...`);
        await upsertDriveFile(accessToken, {
          folderId: folder.id,
          fileName: indexFileName,
          mimeType: 'application/json',
          content: JSON.stringify(
            {
              schemaVersion: 'classturn-open-sources-v1',
              generatedAt: new Date().toISOString(),
              totalSources: openSources.length,
              sources: openSources,
            },
            null,
            2
          ),
          existingFileId: byName.get(indexFileName)?.id,
        });

        const subFolderCache = new Map<string, { folder: DriveFolderInfo; filesByName: Map<string, DriveFileEntry> }>();

        // Save all uniform MCQ batches sequentially (both JSON and CSV)
        for (let i = 0; i < action.batches.length; i += 1) {
          const batch = action.batches[i];
          let targetFolderId = folder.id;
          let targetMap = byName;

          if (organizeByCategoryFolder) {
            const subName = getCategoryDriveFolderName(batch.categoryId);
            let cached = subFolderCache.get(subName);
            if (!cached) {
              setSyncProgressText(`Preparing category folder ${subName}...`);
              const subFolder = await findOrCreateDriveFolder(accessToken, subName, folder.id);
              const subFiles = await listDriveFolderFiles(accessToken, subFolder.id);
              cached = {
                folder: subFolder,
                filesByName: new Map(subFiles.map((f) => [f.name, f])),
              };
              subFolderCache.set(subName, cached);
            }
            targetFolderId = cached.folder.id;
            targetMap = cached.filesByName;
          }

          setSyncProgressText(
            `Saving Batch ${i + 1} of ${action.batches.length}: ${batch.categoryName} (${batch.questionCount} MCQs)...`
          );

          await upsertDriveFile(accessToken, {
            folderId: targetFolderId,
            fileName: batch.fileName,
            mimeType: 'application/json',
            content: JSON.stringify(batch, null, 2),
            existingFileId: targetMap.get(batch.fileName)?.id,
          });

          const csvName = batch.fileName.replace(/\.json$/i, '.csv');
          await upsertDriveFile(accessToken, {
            folderId: targetFolderId,
            fileName: csvName,
            mimeType: 'text/csv',
            content: serializeUniformBatchToCsv(batch),
            existingFileId: targetMap.get(csvName)?.id,
          });
        }

        setStatusMessage(
          `Saved all ${action.batches.length} uniform MCQ batches (${totalUniformMcqs} MCQs in JSON + CSV) ${
            organizeByCategoryFolder ? 'organized into 9 category sub-folders inside' : 'directly inside'
          } "${folder.name}".`
        );
      } else if (action.type === 'delete-file') {
        setSyncProgressText(`Deleting ${action.file.name}...`);
        await deleteDriveFile(accessToken, action.file.id);
        setStatusMessage(`Deleted "${action.file.name}" from Google Drive.`);
      }

      const refreshed = await listDriveFolderFiles(accessToken, folder.id);
      setDriveFiles(refreshed);
    } catch (err) {
      handleDriveError(err);
    } finally {
      setIsSyncing(false);
      setSyncProgressText(null);
    }
  };

  const handleLoadFromDrive = async (file: DriveFileEntry) => {
    if (!accessToken) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSyncing(true);
    setSyncProgressText(`Downloading ${file.name} from Google Drive...`);
    try {
      const text = await downloadDriveFileText(accessToken, file.id);
      const parsed = parseUniformBatchFile(text);
      if (!parsed.ok) {
        setErrorMessage(parsed.error ?? 'Selected Drive file is not a valid uniform MCQ batch.');
        return;
      }
      onLoadDriveQuestions(parsed.batchTitle ?? file.name, parsed.questions);
    } catch (err) {
      handleDriveError(err);
    } finally {
      setIsSyncing(false);
      setSyncProgressText(null);
    }
  };

  const handleFetchLiveOpenTdbBatch = async () => {
    setIsFetchingOpenTdb(true);
    setErrorMessage(null);
    setStatusMessage(null);
    const preset =
      OPEN_TDB_PRESETS.find((p) => p.id === selectedOpenTdbCategoryId) ?? OPEN_TDB_PRESETS[0];
    try {
      const res = await fetch(
        `https://opentdb.com/api.php?amount=${selectedOpenTdbCount}&type=multiple&category=${preset.id}`
      );
      if (!res.ok) throw new Error('Open Trivia Database API is temporarily unavailable.');
      const data = (await res.json()) as { response_code: number; results?: OpenTdbItem[] };
      if (!data.results || data.results.length === 0) {
        throw new Error(
          'OpenTDB did not return enough questions for that size. Try 15 MCQs or another subject.'
        );
      }
      const nextBatchNum = batches.length + 1;
      const tag = `${preset.slug}-${Date.now()}`;
      const uniformQs = convertOpenTdbToUniformQuestions(data.results, tag);
      const newBatch = createLiveUniformBatchPayload({
        batchNumber: nextBatchNum,
        subjectLabel: preset.label,
        subjectSlug: preset.slug,
        categoryId: preset.categoryId,
        targetExams: preset.targetExams,
        questions: uniformQs,
      });
      onAddLiveBatch(newBatch, uniformQs);
      setStatusMessage(
        `Gathered ${uniformQs.length} fresh CC-BY-SA 4.0 ${preset.label} MCQs as "${newBatch.title}". You can now save it to Google Drive below.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not fetch live open-license MCQ batch.'
      );
    } finally {
      setIsFetchingOpenTdb(false);
    }
  };

  const selectedHfStream = useMemo(
    () =>
      LIVE_OPEN_DATASET_STREAMS.find((s) => s.id === selectedHfStreamId) ??
      LIVE_OPEN_DATASET_STREAMS[0],
    [selectedHfStreamId]
  );

  const currentHfOffset = hfOffsetsByStream[selectedHfStream.id] ?? 0;

  const handleFetchHuggingFaceBulkBatch = async () => {
    setIsFetchingHfBatch(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const url = buildHuggingFaceRowsUrl(selectedHfStream, currentHfOffset, hfBatchSize);
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(
          `Open dataset API returned HTTP ${res.status}. Try a smaller batch size or another dataset stream.`
        );
      }
      const data = (await res.json()) as {
        rows?: Array<{ row_idx?: number; row: Record<string, unknown> }>;
      };
      if (!data.rows || data.rows.length === 0) {
        throw new Error('No additional rows returned at this offset. Reset offset to 0 or pick another dataset.');
      }

      const uniformQs = normalizeHuggingFaceRowsToMcqs(
        data.rows,
        selectedHfStream,
        String(Date.now())
      );
      if (uniformQs.length === 0) {
        throw new Error('Fetched rows did not contain valid 4-option MCQs. Try advancing the offset.');
      }

      const nextBatchNum = batches.length + 1;
      const newBatch = createBulkImportedBatchPayload({
        batchNumber: nextBatchNum,
        stream: selectedHfStream,
        offset: currentHfOffset,
        questions: uniformQs,
      });
      onAddLiveBatch(newBatch, uniformQs);
      setHfOffsetsByStream((prev) => ({
        ...prev,
        [selectedHfStream.id]: currentHfOffset + data.rows!.length,
      }));
      setStatusMessage(
        `Imported ${uniformQs.length} live commercially cleared (${selectedHfStream.license}) MCQs from ${selectedHfStream.providerName} as "${newBatch.title}". Ready to save into ${getCategoryDriveFolderName(selectedHfStream.categoryId)} in Google Drive.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not fetch live commercial dataset batch.'
      );
    } finally {
      setIsFetchingHfBatch(false);
    }
  };

  const downloadBatchLocally = (batch: UniformMcqBatchPayload, format: 'json' | 'csv') => {
    const content =
      format === 'csv' ? serializeUniformBatchToCsv(batch) : JSON.stringify(batch, null, 2);
    const fileName =
      format === 'csv' ? batch.fileName.replace(/\.json$/i, '.csv') : batch.fileName;
    const blob = new Blob([content], {
      type: format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  // Strict auth loading state
  if (isCheckingAuth) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <Loader2 className="w-7 h-7 text-[#167C73] animate-spin mx-auto mb-3" aria-hidden="true" />
        <p className="text-sm font-medium text-[#5A6570]">Checking Google Drive connection...</p>
      </div>
    );
  }

  // Strict signed-out connect screen (zero fake/mock Drive files)
  if (needsAuth) {
    return (
      <div className="max-w-4xl mx-auto py-4">
        <section className="bg-white rounded-2xl border border-[#DCE5E4] shadow-[0_2px_12px_rgba(15,23,42,0.05)] p-8 sm:p-10 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#EEF7F6] border border-[#C5E2DF] text-[#167C73] flex items-center justify-center mx-auto mb-5">
            <HardDrive className="w-6 h-6" />
          </div>

          <p className="text-xs font-semibold tracking-wide text-[#167C73] mb-2">
            Google Drive Batch Storage · 9 Category Sub-Folders · 209,000+ Live Commercial MCQs
          </p>
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1E21] text-balance mb-3">
            Connect Google Drive to Save &amp; Bulk-Import Uniform MCQ Batches
          </h2>
          <p className="text-sm sm:text-base text-[#5A6570] max-w-2xl mx-auto leading-relaxed mb-7">
            Sign in with your Google account (such as <strong className="text-[#1C1E21]">ktraghuram2@gmail.com</strong>) to create{' '}
            <strong className="text-[#1C1E21]">ClassTurn MCQ Bank — All India</strong> with organized
            category sub-folders, upload all {batches.length} built-in uniform batches ({totalUniformMcqs}{' '}
            MCQs in JSON &amp; CSV), and pull unlimited additional batches from live commercial datasets
            (MedMCQA, MMLU, SciQ, AI2 ARC &amp; OpenTDB).
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left max-w-3xl mx-auto mb-8">
            <div className="p-4 rounded-xl bg-[#F8FAFB] border border-[#E2E8EA]">
              <p className="font-display font-bold text-sm text-[#167C73] mb-1">
                1. 9 Category Sub-Folders
              </p>
              <p className="text-xs text-[#5A6570] leading-relaxed">
                Automatically organizes JEE, NEET, UPSC, GATE, SSC, Banking, Law/CAT, CA/NET &amp;
                School batches into dedicated Drive sub-folders.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F8FAFB] border border-[#E2E8EA]">
              <p className="font-display font-bold text-sm text-[#167C73] mb-1">
                2. 209k+ Live Commercial Importer
              </p>
              <p className="text-xs text-[#5A6570] leading-relaxed">
                Fetch batches of 25–100 MCQs live from MIT / CC-BY datasets, auto-tagged with
                Bloom&apos;s L1–L6 levels &amp; uniform schema.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F8FAFB] border border-[#E2E8EA]">
              <p className="font-display font-bold text-sm text-[#167C73] mb-1">
                3. Explicit Confirmations
              </p>
              <p className="text-xs text-[#5A6570] leading-relaxed">
                Every save, overwrite, or delete in Google Drive asks for your clear approval
                first.
              </p>
            </div>
          </div>

          {rememberedEmail && (
            <div className="max-w-xl mx-auto mb-6 p-3.5 rounded-xl bg-[#EEF7F6] border border-[#C5E2DF] text-xs text-[#0F625A] leading-relaxed">
              Signed in previously as <strong className="font-semibold">{rememberedEmail}</strong>.
              For browser security, Google Drive session tokens reset when a page reloads — click{' '}
              <strong className="font-semibold">Sign in with Google</strong> below once to unlock
              your Drive folder and upload all {batches.length} uniform batches ({totalUniformMcqs}{' '}
              MCQs).
            </div>
          )}

          <div className="flex flex-col items-center gap-3">
            <GoogleSignInButton onClick={onSignIn} disabled={isSigningIn} />
            {authNotice && (
              <p role="alert" className="text-xs font-medium text-[#B91C1C] max-w-md">
                {authNotice}
              </p>
            )}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="py-2">
      {/* Authenticated Drive Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-7">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#167C73] mb-1.5">
            Connected to Google Drive · {user?.email ?? 'Google Account'}
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1E21]">
            Uniform Exam MCQ Batches &amp; Google Drive Sync
          </h1>
          <p className="text-sm text-[#5A6570] mt-1 max-w-3xl">
            All {batches.length} Indian exam batches ({totalUniformMcqs} commercially cleared MCQs)
            are normalized to the uniform <span className="font-mono-tabular">classturn-mcq-v1</span>{' '}
            exam schema ready for saving into your Google Drive folder.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setPendingAction({ type: 'save-all', batches })}
            disabled={isSyncing}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#167C73] hover:bg-[#0F625A] disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <CloudUpload className="w-3.5 h-3.5" />
            <span>Save All {batches.length} Batches to Google Drive</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DCE5E4] hover:border-[#B91C1C] text-xs font-semibold text-[#5A6570] hover:text-[#B91C1C] transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </section>

      {/* Immediate One-Click Upload Prompt When Folder Is Empty */}
      {!isLoadingFiles && driveFiles.length === 0 && (
        <section className="mb-6 bg-[#EEF7F6] rounded-2xl border border-[#C5E2DF] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-base text-[#0F625A]">
              Folder Ready: Save All {batches.length} Uniform Exam Batches ({totalUniformMcqs} MCQs)
            </h2>
            <p className="text-xs sm:text-sm text-[#1C1E21]/80 mt-1">
              Click the button on the right to review and confirm uploading all {batches.length}{' '}
              JSON + CSV uniform exam batches and the Master Commercial Sources Index directly into{' '}
              <strong className="font-semibold text-[#1C1E21]">{folderInfo?.name ?? folderName}</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPendingAction({ type: 'save-all', batches })}
            disabled={isSyncing}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#167C73] hover:bg-[#0F625A] disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <CloudUpload className="w-4 h-4" />
            <span>Save All {batches.length} Batches Now</span>
          </button>
        </section>
      )}

      {/* Target Folder Control Bar */}
      <section className="bg-[#F8FAFB] rounded-2xl border border-[#DCE5E4] p-4 sm:p-5 mb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#167C73] whitespace-nowrap">
            <FolderOpen className="w-4 h-4 shrink-0" />
            <label htmlFor="drive-folder-name">Google Drive Folder:</label>
          </div>
          <input
            id="drive-folder-name"
            type="text"
            value={folderName}
            onChange={(e) => setFolderName(e.target.value)}
            className="flex-1 max-w-md px-3.5 py-2 rounded-xl border border-[#DCE5E4] bg-white text-sm text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
          />
          <button
            type="button"
            onClick={() => refreshFolderAndFiles(folderName)}
            disabled={isLoadingFiles || isSyncing}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#167C73] text-[#167C73] hover:bg-[#EEF7F6] text-xs font-semibold whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`} />
            <span>Open / Sync Folder</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="inline-flex items-center gap-2 font-medium text-[#1C1E21] cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={organizeByCategoryFolder}
              onChange={(e) => setOrganizeByCategoryFolder(e.target.checked)}
              className="rounded border-[#CBD6D8] accent-[#167C73]"
            />
            <span>Organize into 9 Category Sub-Folders</span>
          </label>
          {folderInfo?.webViewLink && (
            <a
              href={folderInfo.webViewLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#167C73] hover:underline whitespace-nowrap"
            >
              <span>Open Folder in Google Drive</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          <button
            type="button"
            onClick={() => setShowSchemaPreview((v) => !v)}
            className="font-semibold text-[#5A6570] hover:text-[#1C1E21] underline whitespace-nowrap"
          >
            {showSchemaPreview ? 'Hide Uniform Schema' : 'View Uniform Exam Schema'}
          </button>
        </div>
      </section>

      {/* Bulk Open-Dataset Commercial Importer (209,600+ Live MCQs from MedMCQA, MMLU, SciQ, ARC) */}
      <section className="bg-white rounded-2xl border border-[#C5E2DF] p-5 mb-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 mb-4">
          <div>
            <p className="font-display font-bold text-sm text-[#167C73] flex items-center gap-2">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Bulk Commercial Open-Dataset Importer (209,600+ Live MCQs)</span>
            </p>
            <p className="text-xs text-[#5A6570] mt-1 max-w-3xl">
              Pull real commercially cleared batches (25 / 50 / 100 MCQs at a time) directly from{' '}
              <strong className="text-[#1C1E21]">MedMCQA (MIT)</strong>,{' '}
              <strong className="text-[#1C1E21]">MMLU (MIT)</strong>,{' '}
              <strong className="text-[#1C1E21]">SciQ (CC-BY 4.0)</strong>, and{' '}
              <strong className="text-[#1C1E21]">AI2 ARC Challenge (CC-BY-SA 4.0)</strong> —
              normalized with Subject, Topic, Bloom&apos;s L1–L6 tier, and Drive category folder{' '}
              <span className="font-mono-tabular font-semibold text-[#167C73]">
                {getCategoryDriveFolderName(selectedHfStream.categoryId)}
              </span>
              .
            </p>
          </div>
          <span className="text-xs font-mono-tabular text-[#5A6570] shrink-0">
            License: <strong className="text-[#059669]">{selectedHfStream.license}</strong> · Total Pool:{' '}
            <strong className="text-[#1C1E21]">{selectedHfStream.totalRowsApprox}</strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="hf-dataset-stream" className="sr-only">
            Open commercial dataset stream
          </label>
          <select
            id="hf-dataset-stream"
            value={selectedHfStreamId}
            onChange={(e) => setSelectedHfStreamId(e.target.value)}
            disabled={isFetchingHfBatch || isSyncing}
            className="flex-1 min-w-[260px] px-3 py-2 rounded-xl border border-[#DCE5E4] bg-white text-xs font-medium text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
          >
            {LIVE_OPEN_DATASET_STREAMS.map((stream) => (
              <option key={stream.id} value={stream.id}>
                {stream.label} [{stream.license}]
              </option>
            ))}
          </select>

          <label htmlFor="hf-batch-size" className="sr-only">
            Bulk batch size
          </label>
          <select
            id="hf-batch-size"
            value={hfBatchSize}
            onChange={(e) => setHfBatchSize(Number(e.target.value))}
            disabled={isFetchingHfBatch || isSyncing}
            className="px-3 py-2 rounded-xl border border-[#DCE5E4] bg-white text-xs font-medium text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
          >
            <option value={25}>+25 MCQs</option>
            <option value={50}>+50 MCQs</option>
            <option value={100}>+100 MCQs</option>
          </select>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DCE5E4] bg-[#F8FAFB] text-xs text-[#5A6570]">
            <label htmlFor="hf-offset-input" className="font-medium">
              Offset:
            </label>
            <input
              id="hf-offset-input"
              type="number"
              min={0}
              step={25}
              value={currentHfOffset}
              onChange={(e) =>
                setHfOffsetsByStream((prev) => ({
                  ...prev,
                  [selectedHfStream.id]: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-16 bg-transparent font-mono-tabular font-semibold text-[#1C1E21] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleFetchHuggingFaceBulkBatch}
            disabled={isFetchingHfBatch || isSyncing}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#167C73] hover:bg-[#0F625A] disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            {isFetchingHfBatch ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CloudUpload className="w-3.5 h-3.5" />
            )}
            <span>Fetch Live Commercial Batch</span>
          </button>
        </div>
      </section>

      {/* Live Multi-Subject Open-License MCQ Batch Gatherer (OpenTDB CC-BY-SA 4.0) */}
      <section className="bg-white rounded-2xl border border-[#DCE5E4] p-4 sm:p-5 mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="font-display font-bold text-sm text-[#1C1E21] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#167C73] shrink-0" />
            <span>Quick General Awareness Batch Gatherer (OpenTDB CC-BY-SA 4.0)</span>
          </p>
          <p className="text-xs text-[#5A6570] mt-0.5">
            Pull additional commercially usable GK, Science, History &amp; Math MCQs live from Open
            Trivia Database into <span className="font-mono-tabular">classturn-mcq-v1</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <label htmlFor="opentdb-subject" className="sr-only">
            Subject category
          </label>
          <select
            id="opentdb-subject"
            value={selectedOpenTdbCategoryId}
            onChange={(e) => setSelectedOpenTdbCategoryId(Number(e.target.value))}
            disabled={isFetchingOpenTdb || isSyncing}
            className="px-3 py-2 rounded-xl border border-[#DCE5E4] bg-white text-xs font-medium text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
          >
            {OPEN_TDB_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>

          <label htmlFor="opentdb-count" className="sr-only">
            Batch size
          </label>
          <select
            id="opentdb-count"
            value={selectedOpenTdbCount}
            onChange={(e) => setSelectedOpenTdbCount(Number(e.target.value))}
            disabled={isFetchingOpenTdb || isSyncing}
            className="px-3 py-2 rounded-xl border border-[#DCE5E4] bg-white text-xs font-medium text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
          >
            {BATCH_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                +{size} MCQs
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleFetchLiveOpenTdbBatch}
            disabled={isFetchingOpenTdb || isSyncing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#167C73] bg-[#EEF7F6] hover:bg-[#DCEFED] disabled:opacity-60 text-xs font-semibold text-[#0F625A] transition-colors whitespace-nowrap"
          >
            {isFetchingOpenTdb ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#167C73]" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#167C73]" />
            )}
            <span>Gather New Uniform Batch</span>
          </button>
        </div>
      </section>

      {/* Live Progress / Status / Error Alerts */}
      {syncProgressText && (
        <div
          role="status"
          className="mb-5 p-3.5 rounded-xl bg-[#EEF7F6] border border-[#C5E2DF] text-xs font-semibold text-[#0F625A] flex items-center gap-2.5"
        >
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          <span>{syncProgressText}</span>
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="mb-5 p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-semibold text-[#065F46] flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mb-5 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#B91C1C]"
        >
          {errorMessage}
        </div>
      )}

      {/* Optional Uniform Schema Preview */}
      {showSchemaPreview && batches[0] && (
        <section className="mb-7 bg-white rounded-2xl border border-[#DCE5E4] p-5">
          <h2 className="font-display font-bold text-sm text-[#167C73] mb-2">
            Uniform ClassTurn Exam Pattern (classturn-mcq-v1)
          </h2>
          <pre className="p-4 rounded-xl bg-[#F8FAFB] border border-[#E2E8EA] text-xs font-mono-tabular text-[#1C1E21] overflow-x-auto">
            {JSON.stringify(
              {
                schemaVersion: batches[0].schemaVersion,
                batchId: batches[0].batchId,
                categoryName: batches[0].categoryName,
                markingScheme: batches[0].markingScheme,
                durationMinutes: batches[0].durationMinutes,
                sampleQuestion: batches[0].questions[0],
              },
              null,
              2
            )}
          </pre>
        </section>
      )}

      {/* Ready-to-Save Uniform MCQ Batches Grid */}
      <section aria-labelledby="batches-grid-heading" className="mb-10">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 id="batches-grid-heading" className="font-display font-bold text-xl text-[#1C1E21]">
            Uniform Exam MCQ Batches ({batches.length} Batches · {totalUniformMcqs} MCQs)
          </h2>
          <span className="text-xs text-[#5A6570] tabular-nums">
            Every batch has uniform A/B/C/D options, marking scheme, solutions &amp; commercial license
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {batches.map((batch) => {
            const existingJson = driveFiles.find((f) => f.name === batch.fileName);
            const csvName = batch.fileName.replace(/\.json$/i, '.csv');
            const existingCsv = driveFiles.find((f) => f.name === csvName);

            return (
              <article
                key={batch.batchId}
                className="bg-white rounded-2xl border border-[#DCE5E4] p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs mb-1.5 tabular-nums">
                    <span className="font-mono-tabular font-semibold text-[#167C73]">
                      {batch.batchId.toUpperCase()} · {batch.markingScheme.label}
                    </span>
                    <span className="font-semibold text-[#1C1E21]">
                      {batch.questionCount} Uniform MCQs
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#1C1E21] mb-1">
                    {batch.title}
                  </h3>
                  <p className="text-xs text-[#5A6570] mb-3">
                    {batch.targetExams.join(' · ')}
                  </p>
                  <p className="text-xs text-[#5A6570] mb-4">
                    Drive Status:{' '}
                    <span className={existingJson ? 'font-semibold text-[#059669]' : 'text-[#5A6570]'}>
                      {existingJson ? 'Saved in Google Drive' : 'Not yet uploaded'}
                    </span>
                  </p>
                </div>

                <div className="pt-3.5 border-t border-[#EEF2F3] flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={() =>
                      setPendingAction({
                        type: 'save-single',
                        batch,
                        format: 'json',
                        existing: existingJson,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#167C73] hover:bg-[#0F625A] disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    <CloudUpload className="w-3.5 h-3.5" />
                    <span>{existingJson ? 'Update JSON in Drive' : 'Save JSON to Drive'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={() =>
                      setPendingAction({
                        type: 'save-single',
                        batch,
                        format: 'csv',
                        existing: existingCsv,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#167C73] text-[#167C73] hover:bg-[#EEF7F6] disabled:opacity-60 text-xs font-semibold whitespace-nowrap"
                  >
                    <span>{existingCsv ? 'Update CSV' : 'Save CSV'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => downloadBatchLocally(batch, 'json')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DCE5E4] hover:border-[#167C73] text-xs font-medium text-[#5A6570] hover:text-[#1C1E21] whitespace-nowrap"
                    aria-label={`Download ${batch.title} JSON locally`}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Local</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onLaunchBatchTest(batch)}
                    className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-[#167C73] hover:underline whitespace-nowrap"
                  >
                    <PlayCircle className="w-3.5 h-3.5" />
                    <span>Take Test</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Live Google Drive Folder Files Table */}
      <section aria-labelledby="drive-files-heading">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 id="drive-files-heading" className="font-display font-bold text-xl text-[#1C1E21]">
            Live Files Inside "{folderInfo?.name ?? folderName}"
          </h2>
          <span className="text-xs text-[#5A6570] tabular-nums">
            {driveFiles.length} file(s) synced in Google Drive
          </span>
        </div>

        {isLoadingFiles ? (
          <div className="bg-white rounded-2xl border border-[#DCE5E4] p-8 space-y-3">
            <div className="h-4 bg-[#EEF2F3] rounded w-1/3 animate-pulse" />
            <div className="h-4 bg-[#EEF2F3] rounded w-2/3 animate-pulse" />
            <div className="h-4 bg-[#EEF2F3] rounded w-1/2 animate-pulse" />
          </div>
        ) : driveFiles.length === 0 ? (
          <div className="bg-[#F8FAFB] rounded-2xl border border-dashed border-[#CBD6D8] p-10 text-center">
            <p className="font-display font-semibold text-base text-[#1C1E21] mb-1">
              Your Google Drive folder is currently empty
            </p>
            <p className="text-sm text-[#5A6570] mb-5">
              Click "Save All {batches.length} Batches to Google Drive" above to upload all
              uniform-pattern Indian exam MCQs (JSON + CSV) into this folder.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#DCE5E4] overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F8FAFB] border-b border-[#E2E8EA] text-xs font-semibold text-[#5A6570]">
                  <th className="py-3.5 px-5">File Name</th>
                  <th className="py-3.5 px-4">Format</th>
                  <th className="py-3.5 px-4">Last Modified</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F3] tabular-nums">
                {driveFiles.map((file) => {
                  const isJsonBatch =
                    file.name.endsWith('.json') && file.name.startsWith('Batch_');
                  return (
                    <tr key={file.id} className="hover:bg-[#F8FAFB]/60">
                      <td className="py-3.5 px-5 font-medium text-[#1C1E21]">{file.name}</td>
                      <td className="py-3.5 px-4 text-xs text-[#5A6570]">
                        {file.mimeType.includes('csv') ? 'CSV Spreadsheet' : 'JSON Uniform Batch'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#5A6570]">
                        {file.modifiedTime
                          ? new Date(file.modifiedTime).toLocaleString('en-IN')
                          : 'Just now'}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-3">
                          {isJsonBatch && (
                            <button
                              type="button"
                              onClick={() => handleLoadFromDrive(file)}
                              className="text-xs font-semibold text-[#167C73] hover:underline whitespace-nowrap"
                            >
                              Practice from Drive
                            </button>
                          )}
                          {file.webViewLink && (
                            <a
                              href={file.webViewLink}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs font-semibold text-[#5A6570] hover:text-[#1C1E21] inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <span>Open</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setPendingAction({ type: 'delete-file', file })}
                            className="text-xs font-semibold text-[#B91C1C] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                            aria-label={`Delete ${file.name} from Google Drive`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Mandatory Explicit Confirmation Dialog for All Google Drive Write/Overwrite/Delete Operations */}
      {pendingAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="drive-confirm-title"
          className="fixed inset-0 z-50 bg-[#1C1E21]/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-[#DCE5E4] max-w-lg w-full p-6 shadow-xl">
            <h2
              id="drive-confirm-title"
              className="font-display font-bold text-xl text-[#1C1E21] mb-2"
            >
              {pendingAction.type === 'delete-file'
                ? 'Delete File from Google Drive?'
                : pendingAction.type === 'save-all'
                ? `Save All ${pendingAction.batches.length} Uniform MCQ Batches to Google Drive?`
                : pendingAction.existing
                ? 'Overwrite Existing Batch File in Google Drive?'
                : 'Save Uniform MCQ Batch to Google Drive?'}
            </h2>

            <p className="text-sm text-[#5A6570] leading-relaxed mb-5">
              {pendingAction.type === 'delete-file' ? (
                <>
                  This will permanently remove{' '}
                  <strong className="text-[#1C1E21]">{pendingAction.file.name}</strong> from your
                  Google Drive folder{' '}
                  <strong className="text-[#1C1E21]">{folderInfo?.name ?? folderName}</strong>.
                  This action cannot be undone.
                </>
              ) : pendingAction.type === 'save-all' ? (
                <>
                  This will create or update{' '}
                  <strong className="text-[#1C1E21]">
                    {pendingAction.batches.length * 2 + 1} files
                  </strong>{' '}
                  ({pendingAction.batches.length} JSON batches, {pendingAction.batches.length} CSV
                  batches covering {totalUniformMcqs} uniform MCQs, plus the Master Open Sources
                  Index) inside your Google Drive folder{' '}
                  <strong className="text-[#1C1E21]">{folderInfo?.name ?? folderName}</strong>.
                </>
              ) : (
                <>
                  This will {pendingAction.existing ? 'update' : 'create'}{' '}
                  <strong className="text-[#1C1E21]">
                    {pendingAction.format === 'csv'
                      ? pendingAction.batch.fileName.replace(/\.json$/i, '.csv')
                      : pendingAction.batch.fileName}
                  </strong>{' '}
                  ({pendingAction.batch.questionCount} uniform MCQs) inside your Google Drive folder{' '}
                  <strong className="text-[#1C1E21]">{folderInfo?.name ?? folderName}</strong>.
                </>
              )}
            </p>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="px-4 py-2 rounded-lg border border-[#DCE5E4] text-sm font-semibold text-[#1C1E21] hover:bg-[#F8FAFB]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeConfirmedDriveAction}
                className={`px-4 py-2 rounded-lg text-white text-sm font-semibold ${
                  pendingAction.type === 'delete-file'
                    ? 'bg-[#DC2626] hover:bg-[#B91C1C]'
                    : 'bg-[#167C73] hover:bg-[#0F625A]'
                }`}
              >
                {pendingAction.type === 'delete-file' ? 'Confirm Delete' : 'Confirm & Save to Drive'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
