import React from 'react';
import { Modal, useToast } from '../ui';
import { useLocationPreference } from '../../hooks/useLocation';
import { IndiaLocationSelector } from './IndiaLocationSelector';

interface LocationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LocationModal: React.FC<LocationModalProps> = ({ isOpen, onClose }) => {
  const { location, setLocation } = useLocationPreference();
  const { toast } = useToast();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Choose Your India Dining Location"
      description="Country: India (INR ₹) · Browse across all 28 States & 8 Union Territories, districts, localities, or 6-digit PIN codes."
      size="lg"
    >
      <IndiaLocationSelector
        selectedCity={location}
        onSelectLocation={(sel) => {
          setLocation(sel.city);
          toast({
            title: 'India Location Updated',
            description: `Discovering verified dining venues around ${sel.label} (PIN ${sel.pinCode}).`,
            variant: 'success',
          });
          onClose();
        }}
      />
    </Modal>
  );
};
