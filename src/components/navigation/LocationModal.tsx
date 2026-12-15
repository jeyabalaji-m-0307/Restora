import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, MapPin } from 'lucide-react';
import { Modal, Input, Button, useToast } from '../ui';
import { locationSchema, type LocationFormValues } from '../../lib/validation';
import { INDIAN_DISCOVERY_LOCATIONS, searchIndianLocations } from '../../data/indianLocationsData';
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
    watch,
    formState: { errors },
  } = useForm<LocationFormValues>({
    resolver: zodResolver(locationSchema),
    defaultValues: { city: location },
  });

  const typedQuery = watch('city') ?? '';
  const matchingLocations = searchIndianLocations(typedQuery);
  const displayedLocations =
    matchingLocations.length > 0 ? matchingLocations : INDIAN_DISCOVERY_LOCATIONS;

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
        <p className="text-xs font-semibold text-[#171717]/55 mb-3">
          Indian discovery cities (search by State, City, Locality, or PIN code)
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
          {displayedLocations.map((loc) => {
            const label = `${loc.city}, ${loc.state}`;
            const isActive =
              label.toLowerCase() === location.toLowerCase() ||
              loc.city.toLowerCase() === location.toLowerCase();
            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => handleSelectCity(label)}
                className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[#6F4E37] bg-[#E6E0F0]/75 text-[#2C1E15]'
                    : 'border-[#171717]/10 bg-white text-[#171717]/80 hover:border-[#6F4E37]/40 hover:bg-[#F5F3EF]'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold">{label}</p>
                  <p className="text-[10px] text-[#171717]/55 truncate">
                    {loc.localities.slice(0, 2).join(', ')} · {loc.pinCodes[0]}
                  </p>
                </div>
                {isActive && (
                  <Check className="h-4 w-4 text-[#6F4E37] shrink-0" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
};
