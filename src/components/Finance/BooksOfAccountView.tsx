import React from 'react';
import { Tenant, User as AppUser, Matter } from '../../types';
import { JournalsTable } from './books/JournalsTable';

export interface BooksOfAccountViewProps {
  tenant: Tenant;
  currentUser: AppUser;
  matters?: Matter[];
}

export const BooksOfAccountView: React.FC<BooksOfAccountViewProps> = ({
  tenant,
  currentUser,
  matters,
}) => {
  return (
    <div className="w-full">
      <JournalsTable
        tenant={tenant}
        currentUser={currentUser}
        matters={matters}
      />
    </div>
  );
};
