import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, MapPin } from 'lucide-react';
import { Modal, Input, Button, useToast } from '../ui';
import { locationSchema, type LocationFormValues } from '../../lib/validation';
import { POPULAR_CITIES } from '../../lib/media';
import { useLocationPreference } from '../../hooks/useLocation';

interface LocationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LocationModal: React.FC<LocationModalProps> = ({ isOpen, onClose }) => {
  const { location, setLocation } = useLocationPreference();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LocationFormValues>({
    resolver: zodResolver(locationSchema),
    defaultValues: { city: location },
  });

  const handleSelectCity = (city: string) => {
    setLocation(city);
    reset({ city });
    toast({
      title: 'Location updated',
      description: `Now discovering restaurants around ${city}.`,
      variant: 'success',
    });
    onClose();
  };

  const onSubmit = (values: LocationFormValues) => {
    handleSelectCity(values.city);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Choose your dining location"
      description="Filter nearby restaurants, simulated availability, and neighborhood picks."
      size="sm"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="City or neighborhood"
          placeholder="e.g. San Francisco, CA or SoHo, New York"
          leftIcon={<MapPin className="h-4 w-4" />}
          error={errors.city?.message}
          {...register('city')}
        />
        <Button type="submit" fullWidth>
          Save location
        </Button>
      </form>

      <div className="mt-6 pt-5 border-t border-[#171717]/8">
        <p className="text-xs font-semibold text-[#171717]/55 mb-3">Popular cities</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {POPULAR_CITIES.map((city) => {
            const isActive = city.toLowerCase() === location.toLowerCase();
            return (
              <button
                key={city}
                type="button"
                onClick={() => handleSelectCity(city)}
                className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[#F05A45] bg-[#FEF2F0] text-[#171717]'
                    : 'border-[#171717]/10 bg-white text-[#171717]/80 hover:border-[#171717]/25 hover:bg-[#F5F3EF]'
                }`}
              >
                <span className="truncate">{city}</span>
                {isActive && (
                  <Check className="h-4 w-4 text-[#F05A45] shrink-0" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
};
