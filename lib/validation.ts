import { z } from "zod";

export const MAX_STOPS = 10;
export const MIN_STOPS_TO_OPTIMIZE = 2;

export const latitudeSchema = z
  .number({ error: "Enter a valid latitude." })
  .gte(-90, "Latitude must be between -90 and 90.")
  .lte(90, "Latitude must be between -90 and 90.");

export const longitudeSchema = z
  .number({ error: "Enter a valid longitude." })
  .gte(-180, "Longitude must be between -180 and 180.")
  .lte(180, "Longitude must be between -180 and 180.");

export const stopSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1, "Give this stop a name or address."),
  lat: latitudeSchema,
  lng: longitudeSchema,
});

export const geocodeQuerySchema = z.object({
  query: z
    .string()
    .trim()
    .min(3, "Enter at least 3 characters to search for an address."),
});

export const optimizeRequestSchema = z
  .object({
    stops: z
      .array(stopSchema)
      .min(
        MIN_STOPS_TO_OPTIMIZE,
        `Add at least ${MIN_STOPS_TO_OPTIMIZE} stops to optimize a route.`,
      )
      .max(MAX_STOPS, `A route can have at most ${MAX_STOPS} stops.`),
    startId: z.string().min(1),
    roundTrip: z.boolean(),
  })
  .refine((data) => data.stops.some((stop) => stop.id === data.startId), {
    message: "The starting stop must be one of the provided stops.",
    path: ["startId"],
  });

export const manualStopInputSchema = z.object({
  label: z.string().trim().min(1, "Give this stop a name."),
  lat: z.coerce
    .number({ error: "Enter a valid latitude." })
    .pipe(latitudeSchema),
  lng: z.coerce
    .number({ error: "Enter a valid longitude." })
    .pipe(longitudeSchema),
});
