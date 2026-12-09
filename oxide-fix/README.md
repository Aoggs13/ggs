# OXIDE Survival — repack (clean)

Same bytes as the seller's keyless build you downloaded. The anti-cheat
error at login is NOT in the IPA itself — ultLoader already has the
license check NOP'd (15 KB of NOPs at file offset 0x12c4f8). The error
fires when eSign signing changes anything in the bundle that ultLoader's
integrity table covers.

## Sign in eSign — EXACT settings

- Change Bundle ID:         **OFF** (critical — must keep com.catsbit.oxidesurvivalisland)
- Enable Library Validation: **OFF**
- Weak Signatures:          **ON**
- Keep Entitlements:        **ON** (if visible)
- Inject Dylib:             **OFF** (already injected)
- Remove PlugIns:           **OFF**
- Remove Watch:             **OFF**

Install, launch, see if login passes.
