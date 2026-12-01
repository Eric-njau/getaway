import React from 'react';
import { Tenant, Matter, User, SmartDocsSubTab } from '../types';
import { SmartDocsSuite } from './SmartDocs/SmartDocsSuite';

export interface DocumentAssemblyProps {
  tenant: Tenant;
  currentUser: User;
  matters: Matter[];
  initialSubTab?: SmartDocsSubTab;
  onSubTabChange?: (tab: SmartDocsSubTab) => void;
  isCloudMode?: boolean;
  ownerUid?: string;
  isPlatformOwner?: boolean;
}

export const DocumentAssembly: React.FC<DocumentAssemblyProps> = (props) => {
  return <SmartDocsSuite {...props} />;
};

export { SmartDocsSuite };
export default DocumentAssembly;
