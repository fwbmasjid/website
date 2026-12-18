type CalcMethod = "NORTH_AMERICA" | "MUSLIM_WORLD_LEAGUE" | "EGYPTIAN" | "KARACHI" | "UMM_AL_QURA";
type MadhabType = "HANAFI" | "SHAFI";

export const masjid: {
  name: string;
  timezone: string;
  coordinates: { lat: number; lon: number };
  calc: {
    method: CalcMethod;
    fajrAngle?: number;
    ishaAngle?: number;
    madhab: MadhabType;
  };
} = {
  name: "Islamic Da’awa Center of Fort Walton Beach",
  timezone: "America/Chicago",
  coordinates: { lat: 30.4340716, lon: -86.6071968 },
  calc: {
    method: "NORTH_AMERICA",
    fajrAngle: 15,
    ishaAngle: 15,
    madhab: "SHAFI",
  },
};
