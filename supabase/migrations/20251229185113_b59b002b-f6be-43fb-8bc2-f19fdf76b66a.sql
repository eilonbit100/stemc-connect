-- Create invitation codes table
CREATE TABLE public.invitation_codes (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code text NOT NULL UNIQUE,
  role app_role NOT NULL,
  created_by uuid NOT NULL,
  used_by uuid,
  used_at timestamp with time zone,
  expires_at timestamp with time zone,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.invitation_codes ENABLE ROW LEVEL SECURITY;

-- Admins can manage all invitation codes
CREATE POLICY "Admins can manage invitation codes"
ON public.invitation_codes
FOR ALL
USING (is_user_active(auth.uid()) AND has_role(auth.uid(), 'admin'::app_role));

-- Create index for code lookup
CREATE INDEX idx_invitation_codes_code ON public.invitation_codes(code);
CREATE INDEX idx_invitation_codes_active ON public.invitation_codes(is_active) WHERE is_active = true;