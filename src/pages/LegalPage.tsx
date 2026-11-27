import { Scale, Shield } from 'lucide-react';
import React from 'react';

export const LegalPage: React.FC = () => {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <div className="text-xs font-medium text-cyan-300">Governance & Responsible Data Handling</div>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
          Privacy Policy & Terms of Use
        </h1>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-6 space-y-5 text-xs leading-relaxed text-slate-300">
        <section className="space-y-2">
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
            <Shield className="h-4 w-4 text-cyan-400" />
            1. Privacy-Conscious Location & Photo Handling
          </h2>
          <p>
            Citizens submitting infrastructure reports can enable Coordinate Privacy Masking, which rounds latitude and longitude to three decimal places (~110 m block precision) before persisting to the database.
          </p>
          <p>
            Uploaded photographs undergo server-side MIME and binary magic-byte validation (JPEG, PNG, WebP only, max 5 MB) and are stored with randomized UUID filenames. Avoid capturing identifiable faces or vehicle license plates in street evidence photos.
          </p>
        </section>

        <section className="space-y-2 border-t border-slate-800 pt-4">
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
            <Scale className="h-4 w-4 text-violet-400" />
            2. Non-Affiliation & Simulation Disclaimer
          </h2>
          <p>
            Nagar Pulse X is an independent competition engineering prototype built for TuteDude BUILDATHON 2026. It is not officially integrated with the Brihanmumbai Municipal Corporation (BMC) or any government emergency dispatch system.
          </p>
          <p>
            Prevention Simulator outputs represent hypothetical scenario models and must not be interpreted as real-time flood warnings or official emergency forecasts.
          </p>
        </section>

        <section className="space-y-2 border-t border-slate-800 pt-4">
          <h2 className="font-display text-base font-semibold text-white">
            3. Authentication & Session Security
          </h2>
          <p>
            Account passwords are salted and hashed server-side using scrypt. Session bearer tokens are signed via HMAC-SHA256 and held strictly in application memory rather than browser localStorage.
          </p>
        </section>
      </div>
    </div>
  );
};
