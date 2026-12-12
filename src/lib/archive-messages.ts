export const archiveMessages = {
  ko: {
    title: '보관함', description: 'reporium 계정에 보관한 포크와 저장소별 공개 기록을 찾아보세요.',
    empty: '첫 공개 기록을 보관하면 여기에 표시됩니다.', search: '보관한 저장소 찾기', placeholder: '이름, 소개, 언어, 라이선스',
    versions: '저장된 기록', saved: '저장 시각', open: '기록 보기', current: '현재 저장소 보기', download: '기록 내려받기',
    snapshot: '당시 공개된 내용', releases: '공개 기록', releaseBack: '해당 공개 기록으로', list: '이 기록의 저장소', count: '개 저장소', countOne: '개 저장소',
    historical: '이 페이지는 아래 시각에 보관한 내용입니다.', archive: '보관함으로', none: '조건에 맞는 저장소가 없습니다.',
    originals: '저장소별 기록', connections: '파일 연결도', intro: '저장소 소개',
    forks: 'reporium 포크', forkCount: '개 포크', forkCountOne: '개 포크', noForks: '아직 확인된 포크가 없습니다.',
  },
  en: {
    title: 'Archive', description: 'Browse forks saved in reporium and published repository records.',
    empty: 'Published records will appear here after the first archive.', search: 'Find a saved repository', placeholder: 'Names, summaries, languages, licenses',
    versions: 'Saved versions', saved: 'Saved', open: 'View version', current: 'View current repository', download: 'Download this record',
    snapshot: 'As published', releases: 'Published records', releaseBack: 'Back to published record', list: 'Repositories in this record', count: ' repositories', countOne: ' repository',
    historical: 'This page shows the content saved at the time below.', archive: 'Back to archive', none: 'No matching repositories.',
    originals: 'Repository history', connections: 'File connections', intro: 'Repository overview',
    forks: 'reporium forks', forkCount: ' forks', forkCountOne: ' fork', noForks: 'No confirmed forks yet.',
  },
} as const;
