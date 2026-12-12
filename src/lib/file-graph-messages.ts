export const fileGraphMessages = {
  ko: {
    selected: '선택한 파일', outgoing: '이 파일이 참조하는 파일', incoming: '이 파일을 참조하는 파일',
    openSource: 'GitHub에서 보기', noReferences: '해당 참조가 없습니다.',
    fileSearch: '파일·폴더 경로 검색', searchLabel: '연결된 파일과 폴더 검색', noMatches: '일치하는 경로가 없습니다.',
    sourceLine: '소스 {count}행', scopeLabel: '연결 단위', files: '파일', folders: '폴더',
    fileType: '파일', folderType: '폴더', direction: '화살표는 참조하는 곳에서 참조 대상으로 향합니다.',
    filesInFolder: '연결된 파일 {count}개', folderContents: '이 폴더의 연결된 파일', rootFolder: '저장소 루트',
    folder: '선택한 폴더', foldersOutgoing: '이 폴더가 참조하는 폴더', foldersIncoming: '이 폴더를 참조하는 폴더',
    folderInternal: '폴더 내부 참조 {count}건', relationshipFilter: '연결 유형', allKinds: '모든 유형',
  },
  en: {
    selected: 'Selected file', outgoing: 'Referenced by this file', incoming: 'Files referencing this file',
    openSource: 'View on GitHub', noReferences: 'No matching references.',
    fileSearch: 'Search file or folder paths', searchLabel: 'Search connected files and folders', noMatches: 'No matching paths.',
    sourceLine: 'Source line {count}', scopeLabel: 'Connection scope', files: 'Files', folders: 'Folders',
    fileType: 'File', folderType: 'Folder', direction: 'Arrows point from the reference origin to its target.',
    filesInFolder: '{count} connected files', folderContents: 'Connected files in this folder', rootFolder: 'Repository root',
    folder: 'Selected folder', foldersOutgoing: 'Referenced by this folder', foldersIncoming: 'Folders referencing this folder',
    folderInternal: '{count} references within this folder', relationshipFilter: 'Relationship type', allKinds: 'All types',
  },
} as const;
