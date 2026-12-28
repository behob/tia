-- Keep the original ID array for attribution. Historical enquiries have no verified quantities.
ALTER TABLE enquiries ADD COLUMN requested_lines TEXT
  CHECK (requested_lines IS NULL OR (json_valid(requested_lines)
    AND json_type(requested_lines) = 'array'
    AND json_array_length(requested_lines) = json_array_length(designs)));
