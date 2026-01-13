import { WorkOS } from "@workos-inc/node";

let workosInstance: WorkOS | null = null;

function getWorkOS(): WorkOS {
  if (!workosInstance) {
    if (!process.env.WORKOS_API_KEY) {
      throw new Error("WORKOS_API_KEY environment variable is required");
    }
    workosInstance = new WorkOS(process.env.WORKOS_API_KEY);
  }
  return workosInstance;
}

export const workos = {
  get sso() {
    return getWorkOS().sso;
  },
  get organizations() {
    return getWorkOS().organizations;
  },
};

export const clientId = process.env.WORKOS_CLIENT_ID || "";

export interface SessionUser {
  id: string;
  workosUserId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  profilePictureUrl: string | null;
}

export interface Session {
  user: SessionUser;
  expiresAt: Date;
}
