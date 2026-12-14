import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import type { CityLocation } from "../types/place";
import {
  getStoredLocation,
  saveStoredLocation,
  getDeviceCoordinates,
  reverseGeocode,
} from "../services/locationService";
import CitySelectorModal from "../components/CitySelector/CitySelectorModal";

export interface CityModalAnchor {
  top: number;
  left: number;
  width: number;
  height: number;
  bottom: number;
  right: number;
}

interface LocationContextValue {
  currentLocation: CityLocation;
  isDetectingLocation: boolean;
  locationError: string | null;
  requestDeviceLocation: () => Promise<void>;
  selectCity: (location: CityLocation) => void;
  clearLocationError: () => void;
  isCityModalOpen: boolean;
  openCityModal: (anchorEl?: HTMLElement | null) => void;
  closeCityModal: () => void;
}

const LocationContext = createContext<LocationContextValue | null>(null);

export function LocationProvider({ children }: { children: ReactNode }) {
  const [currentLocation, setCurrentLocation] = useState<CityLocation>(() =>
    getStoredLocation()
  );
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isCityModalOpen, setIsCityModalOpen] = useState(false);
  const [cityModalAnchor, setCityModalAnchor] = useState<CityModalAnchor | null>(null);

  // Sync with localStorage
  useEffect(() => {
    saveStoredLocation(currentLocation);
  }, [currentLocation]);

  const selectCity = useCallback((location: CityLocation) => {
    setCurrentLocation(location);
    setLocationError(null);
  }, []);

  const clearLocationError = useCallback(() => {
    setLocationError(null);
  }, []);

  /**
   * Only requested upon explicit user interaction (e.g. "Use my location").
   */
  const requestDeviceLocation = useCallback(async () => {
    setIsDetectingLocation(true);
    setLocationError(null);

    try {
      const coords = await getDeviceCoordinates();
      const resolved = await reverseGeocode(coords);
      setCurrentLocation(resolved);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to obtain your device location.";
      setLocationError(msg);
    } finally {
      setIsDetectingLocation(false);
    }
  }, []);

  const openCityModal = useCallback((anchorEl?: HTMLElement | null) => {
    if (anchorEl && typeof anchorEl.getBoundingClientRect === "function") {
      const r = anchorEl.getBoundingClientRect();
      setCityModalAnchor({
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
        bottom: r.bottom,
        right: r.right,
      });
    } else {
      setCityModalAnchor(null);
    }
    setIsCityModalOpen(true);
  }, []);
  const closeCityModal = useCallback(() => setIsCityModalOpen(false), []);

  return (
    <LocationContext.Provider
      value={{
        currentLocation,
        isDetectingLocation,
        locationError,
        requestDeviceLocation,
        selectCity,
        clearLocationError,
        isCityModalOpen,
        openCityModal,
        closeCityModal,
      }}
    >
      {children}
      <CitySelectorModal
        isOpen={isCityModalOpen}
        onClose={closeCityModal}
        anchorRect={cityModalAnchor}
      />
    </LocationContext.Provider>
  );
}

export function useLocationState(): LocationContextValue {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error("useLocationState must be used within a LocationProvider");
  }
  return ctx;
}
