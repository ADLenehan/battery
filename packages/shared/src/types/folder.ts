// ============ Folder Types ============

export interface ProjectFolder {
	id: string;
	organizationId: string;
	parentFolderId: string | null;
	name: string;
	slug: string;
	description?: string;
	createdBy?: string;
	createdAt: string;
	updatedAt: string;
}

export interface FolderWithPath extends ProjectFolder {
	path: string;
}

export interface FolderWithChildren extends ProjectFolder {
	children: FolderWithChildren[];
	projectCount?: number;
}

export interface FolderTree {
	folders: FolderWithChildren[];
	rootProjectCount: number;
}

export interface CreateFolderInput {
	organizationId: string;
	parentFolderId?: string;
	name: string;
	slug: string;
	description?: string;
}

export interface UpdateFolderInput {
	name?: string;
	slug?: string;
	description?: string;
	parentFolderId?: string | null;
}

export interface MoveFolderInput {
	folderId: string;
	newParentFolderId: string | null;
}

export interface MoveProjectInput {
	projectId: string;
	folderId: string | null;
}
