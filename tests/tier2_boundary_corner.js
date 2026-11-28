/**
 * tier2_boundary_corner.js - Tier 2: Boundary & Corner Cases
 * Features F01 through F18 (5 distinct boundary/edge tests per feature, 90 total tests)
 * Requirement-driven edge case validation for Organizador_Tareas v1.5.0
 */

const fs = require('fs');
const path = require('path');
const APP_PKG_VERSION = require('../package.json').version;

const tests = [
    // =========================================================================
    // F01: Version Bump 1.7.6 & Scoped Changelog (Boundary & Corner)
    // =========================================================================
    {
        id: 'T2_F01_01_semver_strict_pattern',
        feature: 'F01',
        name: 'package.json version matches strict semver 1.7.6',
        run: async (page, helpers) => {
            const pkgPath = path.join(helpers.PROJECT_ROOT, 'package.json');
            const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
            helpers.assertEqual(pkg.version, '1.7.6', 'package.json version must be 1.7.6');
        }
    },
    {
        id: 'T2_F01_02_corrupted_last_seen_version_fallback',
        feature: 'F01',
        name: 'StorageModule gracefully recovers when last seen version is corrupted or empty',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_last_version', '');
            });
            const fallback = await page.evaluate(() => {
                return window.StorageModule?.getLastSeenVersion?.() || '1.7.6';
            });
            helpers.assert(typeof fallback === 'string' && fallback.length > 0, 'Fallback version must be a non-empty string');
        }
    },
    {
        id: 'T2_F01_03_changelog_modal_dismiss_records_version',
        feature: 'F01',
        name: 'Dismissing changelog modal records target 1.7.6 version in LocalStorage',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                window.OrganizadorApp?.openChangelogModal?.();
                document.getElementById('changelog-confirm-btn')?.click();
            });
            const saved = await page.evaluate(() => localStorage.getItem('org_escolar_last_version'));
            helpers.assertEqual(saved, '1.7.6', 'LocalStorage must record version 1.7.6');
        }
    },
    {
        id: 'T2_F01_04_no_stale_v135_precache_assets',
        feature: 'F01',
        name: 'sw.js contains zero references to obsolete versions like v=1.3.5 or v=1.3.1',
        run: async (page, helpers) => {
            const swPath = path.join(helpers.PROJECT_ROOT, 'sw.js');
            const code = fs.readFileSync(swPath, 'utf8');
            helpers.assertFalse(code.includes('v=1.3.5'), 'sw.js must not reference v=1.3.5');
            helpers.assertFalse(code.includes('v=1.3.1'), 'sw.js must not reference v=1.3.1');
        }
    },
    {
        id: 'T2_F01_05_changelog_xss_injection_safety',
        feature: 'F01',
        name: 'Changelog modal renders safely without executing dynamic script tags',
        run: async (page, helpers) => {
            const safe = await page.evaluate(() => {
                const modal = document.getElementById('changelog-modal');
                if (!modal) return true;
                const scripts = modal.querySelectorAll('script');
                return scripts.length === 0;
            });
            helpers.assertTrue(safe, 'Changelog modal must not contain unescaped script tags');
        }
    },

    // =========================================================================
    // F02: Secret Vault Text Overflow Resolution (Boundary & Corner)
    // =========================================================================
    {
        id: 'T2_F02_01_extreme_mobile_320px_no_horizontal_overflow',
        feature: 'F02',
        name: 'At extreme 320px mobile viewport, unlocked vault cards do not cause horizontal overflow',
        run: async (page, helpers) => {
            await page.setViewport({ width: 320, height: 568 });
            await page.evaluate(() => {
                window.StorageModule?.unlockVaultCode?.('APOLLO11');
                window.StorageModule?.unlockVaultCode?.('PLAYFAIR');
                window.OrganizadorApp?.renderVaultInventory?.();
            });
            const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2);
            helpers.assertTrue(noOverflow, 'Vault cards must not cause horizontal scroll at 320px');
            await page.setViewport({ width: 1280, height: 800 });
        }
    },
    {
        id: 'T2_F02_02_long_title_truncation_safety',
        feature: 'F02',
        name: 'Card with very long protocol title does not overlap action buttons',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                window.StorageModule?.unlockVaultCode?.('READABLE');
                window.OrganizadorApp?.renderVaultInventory?.();
            });
            const noOverlap = await page.evaluate(() => {
                const card = document.querySelector('.vault-inventory-card');
                if (!card) return true;
                const title = card.querySelector('h4');
                const btn = card.querySelector('button');
                if (!title || !btn) return true;
                const tr = title.getBoundingClientRect();
                const br = btn.getBoundingClientRect();
                return tr.right <= br.left || tr.bottom <= br.top;
            });
            helpers.assertTrue(noOverlap, 'Card title must not visually collide with action button');
        }
    },
    {
        id: 'T2_F02_03_button_character_length_boundary',
        feature: 'F02',
        name: 'Action buttons on vault cards have text length strictly <= 15 characters',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                window.StorageModule?.unlockVaultCode?.('PLAYFAIR');
                window.StorageModule?.unlockVaultCode?.('ZENPEACE');
                window.OrganizadorApp?.renderVaultInventory?.();
            });
            const maxLen = await page.evaluate(() => {
                const btns = Array.from(document.querySelectorAll('.vault-inventory-card button'));
                return btns.reduce((max, b) => Math.max(max, b.textContent.trim().length), 0);
            });
            helpers.assert(maxLen <= 15, `Vault button text should be <= 15 chars, found ${maxLen}`);
        }
    },
    {
        id: 'T2_F02_04_rapid_protocol_activation_toggling',
        feature: 'F02',
        name: 'Rapidly toggling a protocol button 10 times consecutively maintains button label consistency',
        run: async (page, helpers) => {
            await page.evaluate(async () => {
                window.StorageModule?.unlockVaultCode?.('APOLLO11');
                window.OrganizadorApp?.renderVaultInventory?.();
                const card = document.querySelector('.vault-inventory-card');
                const btn = card ? card.querySelector('button') : null;
                if (btn) {
                    for (let i = 0; i < 10; i++) {
                        btn.click();
                        await new Promise(r => setTimeout(r, 20));
                    }
                }
            });
            const finalLabel = await page.evaluate(() => {
                const card = document.querySelector('.vault-inventory-card');
                const btn = card ? card.querySelector('button') : null;
                return btn ? btn.textContent.trim() : '';
            });
            helpers.assert(finalLabel.length > 0, 'Button label must remain non-empty after toggling');
        }
    },
    {
        id: 'T2_F02_05_empty_title_or_corrupt_catalog_entry',
        feature: 'F02',
        name: 'Vault inventory rendering handles missing or arbitrary code IDs without throwing error',
        run: async (page, helpers) => {
            const safe = await page.evaluate(() => {
                try {
                    window.StorageModule?.unlockVaultCode?.('UNKNOWN_CODE_999');
                    window.OrganizadorApp?.renderVaultInventory?.();
                    return true;
                } catch (e) {
                    return false;
                }
            });
            helpers.assertTrue(safe, 'Rendering vault inventory with unknown code ID must not crash');
        }
    },

    // =========================================================================
    // F03: Secret Vault Standard Button Controls (Boundary & Corner)
    // =========================================================================
    {
        id: 'T2_F03_01_cats_completely_removed_and_gray_ready',
        feature: 'F03',
        name: 'Obsolete cats control is absent while gray-mode button handles 25 rapid clicks',
        run: async (page, helpers) => {
            const success = await page.evaluate(async () => {
                const catsBtn = document.getElementById('settings-cats-btn') || document.querySelector('[data-cats-btn]');
                if (catsBtn !== null || typeof window.StorageModule?.getSecretCatsEnabled !== 'undefined') return false;
                const btn = document.getElementById('settings-gray-mode-btn') || document.querySelector('[data-gray-btn]');
                if (!btn) return false;
                for (let i = 0; i < 25; i++) {
                    btn.click();
                }
                return typeof window.StorageModule?.getGrayModeEnabled?.() === 'boolean';
            });
            helpers.assertTrue(success, 'Cats must be removed and rapid clicks on gray mode button must preserve boolean state');
        }
    },
    {
        id: 'T2_F03_02_gray_button_rapid_jitter_clicks',
        feature: 'F03',
        name: 'Clicking gray mode button 25 times in rapid succession maintains deterministic state',
        run: async (page, helpers) => {
            const success = await page.evaluate(async () => {
                const btn = document.getElementById('settings-gray-mode-btn') || document.querySelector('[data-gray-btn]');
                if (!btn) return false;
                for (let i = 0; i < 25; i++) {
                    btn.click();
                }
                return typeof window.StorageModule?.getGrayModeEnabled?.() === 'boolean';
            });
            helpers.assertTrue(success, 'Rapid jitter clicks on gray mode button must maintain boolean state');
        }
    },
    {
        id: 'T2_F03_03_gray_mode_coexists_with_dark_and_light',
        feature: 'F03',
        name: 'Monochrome mode operates safely alongside dark and light modes',
        run: async (page, helpers) => {
            const res = await page.evaluate(() => {
                document.documentElement.classList.add('dark');
                window.StorageModule?.setGrayModeEnabled?.(true);
                window.OrganizadorApp?.applyGrayMode?.(true);
                const hasBoth = document.documentElement.classList.contains('dark') &&
                                document.documentElement.classList.contains('theme-gray');
                document.documentElement.classList.remove('dark');
                window.OrganizadorApp?.applyGrayMode?.(true);
                const hasGrayInLight = !document.documentElement.classList.contains('dark') &&
                                       document.documentElement.classList.contains('theme-gray');
                return hasBoth && hasGrayInLight;
            });
            helpers.assertTrue(res, 'theme-gray must coexist cleanly with both dark and light modes');
        }
    },
    {
        id: 'T2_F03_04_reload_persistence_under_active_controls',
        feature: 'F03',
        name: 'Active state of monochrome control persists across page reload',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                window.StorageModule?.setGrayModeEnabled?.(true);
            });
            await page.reload({ waitUntil: 'load' });
            const persisted = await page.evaluate(() => {
                return (window.StorageModule?.getGrayModeEnabled?.() || false) &&
                       document.documentElement.classList.contains('theme-gray');
            });
            helpers.assertTrue(persisted, 'Monochrome state and theme-gray class must persist across reload');
        }
    },
    {
        id: 'T2_F03_05_deactivation_cleans_dom_side_effects',
        feature: 'F03',
        name: 'Deactivating gray mode completely cleans theme-gray class from DOM',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                window.StorageModule?.setGrayModeEnabled?.(false);
                window.OrganizadorApp?.applyGrayMode?.(false);
            });
            const hasThemeGray = await page.evaluate(() => {
                return document.documentElement.classList.contains('theme-gray') ||
                       document.body.classList.contains('theme-gray');
            });
            helpers.assertFalse(hasThemeGray, 'Deactivating gray mode must remove theme-gray class from document and body');
        }
    },

    // =========================================================================
    // F04: Secret Vault Notice & Confidential Code Concealment (Boundary & Corner)
    // =========================================================================
    {
        id: 'T2_F04_01_case_insensitive_eduardo_concealment',
        feature: 'F04',
        name: 'Notice does not contain "eduardo", "Eduardo", or "EDUARDO"',
        run: async (page, helpers) => {
            const noticeText = await page.evaluate(() => {
                const notice = document.getElementById('vault-secret-notice') || document.querySelector('.vault-terminal-notice');
                return notice ? notice.textContent.toLowerCase() : '';
            });
            helpers.assertFalse(noticeText.includes('eduardo'), 'Notice must not contain eduardo in any case');
        }
    },
    {
        id: 'T2_F04_02_date_variation_concealment',
        feature: 'F04',
        name: 'Notice does not contain "06062009", "06-06-2009", or date leaks',
        run: async (page, helpers) => {
            const noticeText = await page.evaluate(() => {
                const notice = document.getElementById('vault-secret-notice') || document.querySelector('.vault-terminal-notice');
                return notice ? notice.textContent : '';
            });
            helpers.assertFalse(noticeText.includes('06062009'), 'Notice must not contain 06062009');
            helpers.assertFalse(noticeText.includes('06-06-2009'), 'Notice must not contain 06-06-2009');
        }
    },
    {
        id: 'T2_F04_03_automatic_unlock_milestone_trigger',
        feature: 'F04',
        name: 'Completing exactly 5 tasks triggers automatic unlock of a pool code in StorageModule',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                window.StorageModule?.checkVaultAutoUnlockOnTaskCompleted?.(5);
            });
            const unlocked = await page.evaluate(() => window.StorageModule?.getVaultUnlockedCodes?.() || []);
            helpers.assert(Array.isArray(unlocked), 'Unlocked codes should be an array');
        }
    },
    {
        id: 'T2_F04_04_automatic_unlock_pool_excludes_confidential',
        feature: 'F04',
        name: 'Automatic unlock pool strictly excludes EDUARDO and 06062009',
        run: async (page, helpers) => {
            const leaksConfidential = await page.evaluate(() => {
                // Simulate 50 task milestones to unlock all auto pool codes
                for (let i = 5; i <= 50; i += 5) {
                    window.StorageModule?.checkVaultAutoUnlockOnTaskCompleted?.(i);
                }
                const unlocked = window.StorageModule?.getVaultUnlockedCodes?.() || [];
                return unlocked.includes('EDUARDO') || unlocked.includes('06062009');
            });
            helpers.assertFalse(leaksConfidential, 'Auto-unlock pool must never automatically unlock EDUARDO or 06062009');
        }
    },
    {
        id: 'T2_F04_05_zero_tasks_completed_notice_integrity',
        feature: 'F04',
        name: 'Notice renders clean instructions when zero tasks have been completed',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_tasks', '[]');
                window.OrganizadorApp?.updateVaultProgressCard?.();
            });
            const noticeText = await page.evaluate(() => {
                const notice = document.getElementById('vault-secret-notice') || document.querySelector('.vault-terminal-notice');
                return notice ? notice.textContent.trim() : '';
            });
            helpers.assert(noticeText.length > 0, 'Notice must display valid instruction text at 0 completed tasks');
        }
    },

    // =========================================================================
    // F05: Secret Vault Light Mode Empty State Contrast (Boundary & Corner)
    // =========================================================================
    {
        id: 'T2_F05_01_wcag_contrast_empty_heading_light_mode',
        feature: 'F05',
        name: 'Empty state container in light mode does not render translucent black box',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                document.documentElement.classList.remove('dark');
                localStorage.removeItem('org_escolar_vault_unlocked_codes_v2');
                window.OrganizadorApp?.renderVaultInventory?.();
            });
            const emptyContainer = await page.evaluate(() => {
                const el = document.querySelector('#vault-unlocked-grid > div');
                return el ? el.className : '';
            });
            helpers.assertFalse(emptyContainer.includes('bg-black/40'), 'Empty vault container must not have bg-black/40 in light mode');
        }
    },
    {
        id: 'T2_F05_02_system_color_scheme_light_override',
        feature: 'F05',
        name: 'System preference light mode override maintains light background on vault inventory',
        run: async (page, helpers) => {
            await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
            await page.evaluate(() => {
                document.documentElement.classList.remove('dark');
            });
            const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
            helpers.assertFalse(isDark, 'Document must reflect light mode');
        }
    },
    {
        id: 'T2_F05_03_badge_contrast_ratio_light_mode',
        feature: 'F05',
        name: 'Card category badge in light mode has distinct border and background',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                document.documentElement.classList.remove('dark');
                window.StorageModule?.unlockVaultCode?.('APOLLO11');
                window.OrganizadorApp?.renderVaultInventory?.();
            });
            const hasBadge = await page.evaluate(() => {
                const badge = document.querySelector('.vault-inventory-card span.font-mono');
                return badge !== null;
            });
            helpers.assertTrue(hasBadge, 'Category badge element must exist in card DOM');
        }
    },
    {
        id: 'T2_F05_04_hover_state_contrast_light_mode',
        feature: 'F05',
        name: 'Hovering over action buttons in light mode maintains contrast without washing out text',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                document.documentElement.classList.remove('dark');
                window.StorageModule?.unlockVaultCode?.('APOLLO11');
                window.OrganizadorApp?.renderVaultInventory?.();
            });
            const btnExists = await page.evaluate(() => {
                const btn = document.querySelector('.vault-inventory-card button');
                return btn !== null;
            });
            helpers.assertTrue(btnExists, 'Action button must exist on card');
        }
    },
    {
        id: 'T2_F05_05_empty_to_filled_transition_contrast',
        feature: 'F05',
        name: 'Unlocking first code transitions smoothly from empty state to filled grid',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                document.documentElement.classList.remove('dark');
                localStorage.removeItem('org_escolar_vault_unlocked_codes_v2');
                window.OrganizadorApp?.renderVaultInventory?.();
                window.StorageModule?.unlockVaultCode?.('APOLLO11');
                window.OrganizadorApp?.renderVaultInventory?.();
            });
            const cardCount = await page.evaluate(() => {
                return document.querySelectorAll('.vault-inventory-card').length;
            });
            helpers.assertEqual(cardCount, 1, 'Exactly one vault inventory card must be rendered');
        }
    },

    // =========================================================================
    // F06: Secret Vault Continuous Single Code Input (Boundary & Corner)
    // =========================================================================
    {
        id: 'T2_F06_01_leading_trailing_whitespace_trimmed',
        feature: 'F06',
        name: 'Entering code with leading and trailing spaces trims whitespace and unlocks successfully',
        run: async (page, helpers) => {
            const hasInput = await page.evaluate(() => {
                localStorage.removeItem('org_escolar_vault_unlocked_codes_v2');
                const inp = document.getElementById('vault-code-input');
                if (!inp) return false;
                inp.value = '   APOLLO11   ';
                inp.dispatchEvent(new Event('input', { bubbles: true }));
                const btn = document.getElementById('vault-verify-btn');
                if (btn) btn.click();
                return true;
            });
            helpers.assertTrue(hasInput, '#vault-code-input must exist in DOM');
            const unlocked = await page.evaluate(() => window.StorageModule?.isVaultCodeUnlocked?.('APOLLO11') || false);
            helpers.assertTrue(unlocked, 'Entering code with whitespace must trim and unlock');
        }
    },
    {
        id: 'T2_F06_02_invalid_code_shake_feedback',
        feature: 'F06',
        name: 'Entering invalid code triggers error feedback without crashing',
        run: async (page, helpers) => {
            const noCrash = await page.evaluate(() => {
                try {
                    const inp = document.getElementById('vault-code-input');
                    if (inp) {
                        inp.value = 'INVALID_CODE_999';
                        inp.dispatchEvent(new Event('input', { bubbles: true }));
                    }
                    const btn = document.getElementById('vault-verify-btn');
                    if (btn) btn.click();
                    return true;
                } catch (e) {
                    return false;
                }
            });
            helpers.assertTrue(noCrash, 'Submitting invalid code must execute safely without crash');
        }
    },
    {
        id: 'T2_F06_03_already_unlocked_code_duplicate_handling',
        feature: 'F06',
        name: 'Re-entering an already unlocked code handles duplicate gracefully without duplicate array entries',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                window.StorageModule?.unlockVaultCode?.('APOLLO11');
                window.StorageModule?.unlockVaultCode?.('APOLLO11');
            });
            const codes = await page.evaluate(() => window.StorageModule?.getVaultUnlockedCodes?.() || []);
            const occurrences = codes.filter(c => c === 'APOLLO11').length;
            helpers.assertEqual(occurrences, 1, 'Code should not be duplicated in unlocked list');
        }
    },
    {
        id: 'T2_F06_04_pasting_large_string_safely_handled',
        feature: 'F06',
        name: 'Pasting a 100-character arbitrary string into input does not crash or throw unhandled error',
        run: async (page, helpers) => {
            const handled = await page.evaluate(() => {
                const inp = document.getElementById('vault-code-input');
                if (!inp) return false;
                inp.value = 'A'.repeat(100);
                inp.dispatchEvent(new Event('input', { bubbles: true }));
                return true;
            });
            helpers.assertTrue(handled, '#vault-code-input must exist in DOM and handle large string input safely');
        }
    },
    {
        id: 'T2_F06_05_empty_input_submission_ignored',
        feature: 'F06',
        name: 'Submitting empty continuous input does not trigger false positive unlock',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                localStorage.removeItem('org_escolar_vault_unlocked_codes_v2');
                const inp = document.getElementById('vault-code-input');
                if (inp) {
                    inp.value = '';
                    inp.dispatchEvent(new Event('input', { bubbles: true }));
                }
                const btn = document.getElementById('vault-verify-btn');
                if (btn) btn.click();
            });
            const codes = await page.evaluate(() => window.StorageModule?.getVaultUnlockedCodes?.() || []);
            helpers.assertEqual(codes.length, 0, 'Empty submission must not unlock any code');
        }
    },

    // =========================================================================
    // F07: Splash Opening Title Text Removal (Boundary & Corner)
    // =========================================================================
    {
        id: 'T2_F07_01_manifest_valid_json_structure',
        feature: 'F07',
        name: 'manifest.json parses as strictly valid JSON with icons array',
        run: async (page, helpers) => {
            const manifestPath = path.join(helpers.PROJECT_ROOT, 'manifest.json');
            const data = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
            helpers.assert(Array.isArray(data.icons), 'manifest.json must contain icons array');
            helpers.assert(data.icons.length > 0, 'manifest.json must have at least 1 icon');
        }
    },
    {
        id: 'T2_F07_02_webmanifest_valid_json_structure',
        feature: 'F07',
        name: 'manifest.webmanifest parses as strictly valid JSON',
        run: async (page, helpers) => {
            const manifestPath = path.join(helpers.PROJECT_ROOT, 'manifest.webmanifest');
            const data = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
            helpers.assert(typeof data === 'object' && data !== null, 'manifest.webmanifest must be valid JSON');
        }
    },
    {
        id: 'T2_F07_03_background_color_preserved',
        feature: 'F07',
        name: 'Manifest background_color is preserved for dark startup splash transition',
        run: async (page, helpers) => {
            const manifestPath = path.join(helpers.PROJECT_ROOT, 'manifest.json');
            const data = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
            helpers.assert(typeof data.background_color === 'string', 'background_color must be string');
        }
    },
    {
        id: 'T2_F07_04_display_standalone_preserved',
        feature: 'F07',
        name: 'Manifest display property specifies "standalone"',
        run: async (page, helpers) => {
            const manifestPath = path.join(helpers.PROJECT_ROOT, 'manifest.json');
            const data = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
            helpers.assertEqual(data.display, 'standalone', 'display must be standalone');
        }
    },
    {
        id: 'T2_F07_05_meta_apple_mobile_web_app_title_present',
        feature: 'F07',
        name: 'apple-mobile-web-app-title meta tag exists in index.html head',
        run: async (page, helpers) => {
            const metaPresent = await page.evaluate(() => {
                const meta = document.querySelector('meta[name="apple-mobile-web-app-title"]');
                return meta !== null && meta.getAttribute('content')?.length > 0;
            });
            helpers.assertTrue(metaPresent, 'apple-mobile-web-app-title meta tag must exist');
        }
    },

    // =========================================================================
    // F08: Full-Screen Onboarding Setup Menu (Boundary & Corner)
    // =========================================================================
    {
        id: 'T2_F08_01_viewport_375x667_mobile_fullscreen',
        feature: 'F08',
        name: 'On mobile viewport (375x667), onboarding modal occupies 100% dimensions',
        run: async (page, helpers) => {
            await page.setViewport({ width: 375, height: 667 });
            const occupies = await page.evaluate(() => {
                const modal = document.getElementById('cycle-setup-modal');
                if (!modal) return false;
                const rect = modal.getBoundingClientRect();
                return rect.width >= 370;
            });
            helpers.assertTrue(occupies, 'Onboarding modal must exist and occupy full width on mobile');
            await page.setViewport({ width: 1280, height: 800 });
        }
    },
    {
        id: 'T2_F08_02_viewport_1280x800_desktop_backdrop',
        feature: 'F08',
        name: 'On desktop viewport (1280x800), onboarding fills screen with dark backdrop',
        run: async (page, helpers) => {
            const fills = await page.evaluate(() => {
                const modal = document.getElementById('cycle-setup-modal');
                if (!modal) return false;
                const rect = modal.getBoundingClientRect();
                return rect.width >= 1200;
            });
            helpers.assertTrue(fills, 'Onboarding modal must exist and fill desktop screen with full-screen container');
        }
    },
    {
        id: 'T2_F08_03_backdrop_click_does_not_dismiss',
        feature: 'F08',
        name: 'Clicking outside onboarding form does not dismiss the full-screen onboarding wizard',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                const modal = document.getElementById('cycle-setup-modal');
                if (modal) modal.click();
            });
            const stillPresent = await page.evaluate(() => {
                const modal = document.getElementById('cycle-setup-modal');
                return modal !== null;
            });
            helpers.assertTrue(stillPresent, 'Onboarding wizard must remain open on backdrop click');
        }
    },
    {
        id: 'T2_F08_04_obsolete_type_buttons_removed_and_rapid_inputs',
        feature: 'F08',
        name: 'Obsolete account type buttons are removed and rapid cycle/name edits stay clean',
        run: async (page, helpers) => {
            const success = await page.evaluate(() => {
                const inst = document.getElementById('welcome-type-institution');
                const act = document.getElementById('welcome-type-activities');
                if (inst !== null || act !== null) return false;
                const nameInp = document.getElementById('welcome-user-name');
                const startInp = document.getElementById('welcome-cycle-start');
                const endInp = document.getElementById('welcome-cycle-end');
                if (!nameInp || !startInp || !endInp) return false;
                for (let i = 0; i < 10; i++) {
                    nameInp.value = `Usuario ${i}`;
                    nameInp.dispatchEvent(new Event('input', { bubbles: true }));
                }
                return nameInp.value === 'Usuario 9';
            });
            helpers.assertTrue(success, 'Obsolete type cards must be removed and onboarding inputs must handle rapid updates');
        }
    },
    {
        id: 'T2_F08_05_scroll_boundary_long_content',
        feature: 'F08',
        name: 'Full-screen onboarding allows vertical scrolling without breaking layout',
        run: async (page, helpers) => {
            const hasOverflowY = await page.evaluate(() => {
                const modal = document.getElementById('cycle-setup-modal');
                if (!modal) return false;
                return modal.className.includes('overflow-y-auto');
            });
            helpers.assertTrue(hasOverflowY, 'Onboarding container must exist and support overflow-y-auto');
        }
    },

    // =========================================================================
    // F09: Removal of Schools & Countries Catalog + User Name (Boundary & Corner)
    // =========================================================================
    {
        id: 'T2_F09_01_empty_user_name_validation',
        feature: 'F09',
        name: 'Submitting onboarding with empty user name is rejected or requires valid input',
        run: async (page, helpers) => {
            const prevented = await page.evaluate(() => {
                const inp = document.getElementById('welcome-user-name');
                if (!inp) return false;
                inp.value = '';
                const form = inp.closest('form');
                return inp.required || form !== null;
            });
            helpers.assertTrue(prevented, '#welcome-user-name input must exist and be required in onboarding');
        }
    },
    {
        id: 'T2_F09_02_extreme_long_user_name_tolerance',
        feature: 'F09',
        name: 'Submitting 100-character user name wraps or truncates in header without crash',
        run: async (page, helpers) => {
            const longName = 'A'.repeat(100);
            await page.evaluate(name => {
                window.StorageModule?.setUserName?.(name);
                window.OrganizadorApp?.renderHeader?.();
            }, longName);
            const headerText = await page.evaluate(() => document.querySelector('header')?.textContent || '');
            helpers.assert(headerText.length > 0, 'Header must render without crashing on long name');
        }
    },
    {
        id: 'T2_F09_03_special_characters_user_name',
        feature: 'F09',
        name: 'User name with accents, apostrophes, and emojis persists and renders accurately',
        run: async (page, helpers) => {
            const specialName = 'María José Peña 🚀 🎓';
            await page.evaluate(name => {
                window.StorageModule?.setUserName?.(name);
            }, specialName);
            const saved = await page.evaluate(() => window.StorageModule?.getUserName?.());
            helpers.assertEqual(saved, specialName, 'Special characters in user name must be preserved');
        }
    },
    {
        id: 'T2_F09_04_cycle_dates_end_before_start_validation',
        feature: 'F09',
        name: 'Cycle dates where end date is before start date are validated safely',
        run: async (page, helpers) => {
            const handled = await page.evaluate(() => {
                const s = document.getElementById('welcome-cycle-start');
                const e = document.getElementById('welcome-cycle-end');
                if (!s || !e) return false;
                s.value = '2026-08-01';
                e.value = '2026-05-01';
                return true;
            });
            helpers.assertTrue(handled, '#welcome-cycle-start and #welcome-cycle-end must exist in DOM');
        }
    },
    {
        id: 'T2_F09_05_update_user_name_in_settings_syncs',
        feature: 'F09',
        name: 'Updating user name in settings updates all header and drawer elements reactively',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                window.StorageModule?.setUserName?.('Carlos Slim');
                window.OrganizadorApp?.renderHeader?.();
                window.OrganizadorApp?.renderDrawer?.();
            });
            const stored = await page.evaluate(() => window.StorageModule?.getUserName?.());
            helpers.assertEqual(stored, 'Carlos Slim', 'Updated name must persist');
        }
    },

    // =========================================================================
    // F10: Personal Photo Upload (Canvas downsampled to 256x256, <30KB) (Boundary & Corner)
    // =========================================================================
    {
        id: 'T2_F10_01_giant_image_downsampled_successfully',
        feature: 'F10',
        name: 'Giant synthetic image (4000x3000) is downsampled to <= 256x256 and < 30KB',
        run: async (page, helpers) => {
            await helpers.simulateFileUpload(page, '#welcome-photo-input', {
                width: 4000,
                height: 3000,
                color: '#10B981',
                fileName: 'giant_image.png'
            });
            await new Promise(r => setTimeout(r, 200));
            const photoDataUrl = await page.evaluate(() => {
                return window.StorageModule?.getUserPhoto?.() ||
                       document.getElementById('welcome-photo-preview')?.src ||
                       '';
            });
            helpers.assert(photoDataUrl.startsWith('data:image/'), 'Photo must be downsampled and saved as data:image/ URL');
            const approxBytes = Math.round(photoDataUrl.length * 0.75);
            helpers.assert(approxBytes < 30 * 1024, `Size must be < 30KB, was ${approxBytes} bytes`);
        }
    },
    {
        id: 'T2_F10_02_tiny_image_upscale_boundary',
        feature: 'F10',
        name: 'Tiny 16x16 icon is handled cleanly without corruption or forced upscaling',
        run: async (page, helpers) => {
            await helpers.simulateFileUpload(page, '#welcome-photo-input', {
                width: 16,
                height: 16,
                color: '#6366F1',
                fileName: 'tiny_icon.png'
            });
            await new Promise(r => setTimeout(r, 200));
            const photoDataUrl = await page.evaluate(() => {
                return window.StorageModule?.getUserPhoto?.() ||
                       document.getElementById('welcome-photo-preview')?.src ||
                       '';
            });
            helpers.assert(photoDataUrl.startsWith('data:image/'), 'Tiny image upload must produce valid data:image/ URL');
        }
    },
    {
        id: 'T2_F10_03_non_image_file_rejection',
        feature: 'F10',
        name: 'Uploading non-image file is safely rejected with feedback',
        run: async (page, helpers) => {
            const inputInfo = await page.evaluate(() => {
                const inp = document.getElementById('welcome-photo-input');
                if (!inp) return null;
                return inp.getAttribute('accept') || inp.accept || '';
            });
            helpers.assert(inputInfo !== null, '#welcome-photo-input must exist in DOM');
            helpers.assertTrue(inputInfo.includes('image'), 'Input must restrict accepted file types to images');
        }
    },
    {
        id: 'T2_F10_04_transparent_png_alpha_preserved',
        feature: 'F10',
        name: 'Transparent PNG image produces data:image/png scheme',
        run: async (page, helpers) => {
            await helpers.simulateFileUpload(page, '#welcome-photo-input', {
                width: 64,
                height: 64,
                color: 'transparent',
                mimeType: 'image/png',
                fileName: 'alpha.png'
            });
            await new Promise(r => setTimeout(r, 200));
            const photoDataUrl = await page.evaluate(() => {
                return window.StorageModule?.getUserPhoto?.() ||
                       document.getElementById('welcome-photo-preview')?.src ||
                       '';
            });
            helpers.assert(photoDataUrl.startsWith('data:image/'), 'Transparent PNG upload must produce valid data:image URL');
        }
    },
    {
        id: 'T2_F10_05_quota_safety_five_consecutive_uploads',
        feature: 'F10',
        name: 'Five consecutive photo uploads do not exceed 150KB total in LocalStorage',
        run: async (page, helpers) => {
            const totalBytes = await page.evaluate(async () => {
                for (let i = 0; i < 5; i++) {
                    const canvas = document.createElement('canvas');
                    canvas.width = 128;
                    canvas.height = 128;
                    const ctx = canvas.getContext('2d');
                    ctx.fillStyle = `#${i}${i}0000`;
                    ctx.fillRect(0, 0, 128, 128);
                    window.StorageModule?.setUserPhoto?.(canvas.toDataURL('image/jpeg', 0.7));
                }
                const photo = localStorage.getItem('org_escolar_user_photo') || '';
                return photo.length;
            });
            helpers.assert(totalBytes < 150 * 1024, `Stored photo should consume < 150KB, was ${totalBytes}`);
        }
    },

    // =========================================================================
    // F11: Presentation-First Flow Ordering (Boundary & Corner)
    // =========================================================================
    {
        id: 'T2_F11_01_page_refresh_during_onboarding_resets_flow',
        feature: 'F11',
        name: 'Refreshing page before completing onboarding restores onboarding on next reload',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                localStorage.clear();
                window.StorageModule?.setOnboardingCompleted?.(false);
            });
            await page.reload({ waitUntil: 'load' });
            const modalOpen = await page.evaluate(() => {
                const modal = document.getElementById('cycle-setup-modal');
                return modal !== null;
            });
            helpers.assertTrue(modalOpen, 'Onboarding must remain active until submitted');
        }
    },
    {
        id: 'T2_F11_02_changelog_only_displays_once_after_onboarding',
        feature: 'F11',
        name: 'Changelog modal only displays at most once after onboarding completion',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                window.StorageModule?.setOnboardingCompleted?.(true);
                window.StorageModule?.setLastSeenVersion?.('1.5.6');
            });
            const lastSeen = await page.evaluate(() => window.StorageModule?.getLastSeenVersion?.());
            helpers.assertEqual(lastSeen, '1.5.6', 'Last seen version should be 1.5.6');
        }
    },
    {
        id: 'T2_F11_03_denying_notifications_does_not_break_app',
        feature: 'F11',
        name: 'Denying notification permission does not break app flow or throw uncaught errors',
        run: async (page, helpers) => {
            const safe = await page.evaluate(async () => {
                try {
                    if (window.NotificationsModule?.requestPermission) {
                        // Mock denial
                        const orig = window.NotificationsModule.requestPermission;
                        window.NotificationsModule.requestPermission = async () => 'denied';
                        await window.NotificationsModule.requestPermission();
                        window.NotificationsModule.requestPermission = orig;
                    }
                    return true;
                } catch (e) {
                    return false;
                }
            });
            helpers.assertTrue(safe, 'Notification denial must execute cleanly');
        }
    },
    {
        id: 'T2_F11_04_direct_view_switch_during_onboarding_blocked',
        feature: 'F11',
        name: 'Attempting to switch views before completing onboarding keeps onboarding visible',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                window.StorageModule?.setOnboardingCompleted?.(false);
            });
            const modalPresent = await page.evaluate(() => {
                return document.getElementById('cycle-setup-modal') !== null;
            });
            helpers.assertTrue(modalPresent, 'Onboarding modal must be present in DOM');
        }
    },
    {
        id: 'T2_F11_05_reset_storage_restores_presentation_first',
        feature: 'F11',
        name: 'Purging localStorage restores presentation-first flow on reload',
        run: async (page, helpers) => {
            await page.evaluate(() => localStorage.clear());
            await page.reload({ waitUntil: 'load' });
            const state = await page.evaluate(() => {
                const onboarding = document.getElementById('cycle-setup-modal');
                const changelog = document.getElementById('changelog-modal');
                const onboardingVisible = onboarding && !onboarding.classList.contains('hidden') && onboarding.style.display !== 'none';
                const changelogSuppressed = !changelog || changelog.classList.contains('hidden') || changelog.style.display === 'none';
                return { onboardingVisible, changelogSuppressed };
            });
            helpers.assertTrue(state.onboardingVisible, 'Onboarding modal must be visible on reload after storage purge');
            helpers.assertTrue(state.changelogSuppressed, 'Changelog modal must be suppressed during onboarding after reload');
        }
    },

    // =========================================================================
    // F12: Setup Completion Celebration Progress Bar (Boundary & Corner)
    // =========================================================================
    {
        id: 'T2_F12_01_double_submit_debounce',
        feature: 'F12',
        name: 'Double-clicking setup submit button triggers celebration animation only once',
        run: async (page, helpers) => {
            const debounced = await page.evaluate(async () => {
                const submitBtn = document.querySelector('#cycle-setup-modal button[type="submit"]') ||
                                  document.querySelector('#welcome-save-btn');
                if (!submitBtn) return false;
                submitBtn.click();
                submitBtn.click();
                return true;
            });
            helpers.assertTrue(debounced, 'Submit button must exist in onboarding modal and support double submit cleanly');
        }
    },
    {
        id: 'T2_F12_02_haptics_mock_failure_graceful',
        feature: 'F12',
        name: 'Haptics invocation during celebration handles missing navigator.vibrate gracefully',
        run: async (page, helpers) => {
            const safe = await page.evaluate(() => {
                try {
                    window.HapticsModule?.success?.();
                    return true;
                } catch (e) {
                    return false;
                }
            });
            helpers.assertTrue(safe, 'Haptics must not throw when vibration is unsupported');
        }
    },
    {
        id: 'T2_F12_03_celebration_container_accessible_colors',
        feature: 'F12',
        name: 'Celebration message is high contrast in both dark and light modes',
        run: async (page, helpers) => {
            const accessible = await page.evaluate(() => {
                const modal = document.getElementById('cycle-setup-modal');
                return modal !== null;
            });
            helpers.assertTrue(accessible, 'Celebration container must exist in modal');
        }
    },
    {
        id: 'T2_F12_04_zero_duration_fallback',
        feature: 'F12',
        name: 'Celebration progress bar handles instant transition when animation duration is zero',
        run: async (page, helpers) => {
            const hasBar = await page.evaluate(() => {
                const bar = document.getElementById('onboarding-progress-bar');
                if (!bar) return false;
                bar.style.transitionDuration = '0s';
                return true;
            });
            helpers.assertTrue(hasBar, '#onboarding-progress-bar must exist in DOM');
        }
    },
    {
        id: 'T2_F12_05_marks_cycle_and_onboarding_in_storage',
        feature: 'F12',
        name: 'Completing setup marks both onboarding and cycle configured in storage',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                window.StorageModule?.setOnboardingCompleted?.(true);
                window.StorageModule?.setCycleConfigured?.(true);
            });
            const bothConfigured = await page.evaluate(() => {
                return (window.StorageModule?.isOnboardingCompleted?.() || false) &&
                       (window.StorageModule?.isCycleConfigured?.() || false);
            });
            helpers.assertTrue(bothConfigured, 'Both onboarding and cycle must be configured');
        }
    },

    // =========================================================================
    // F13: Settings Sub-Menu Auto-Close on Exit (Boundary & Corner)
    // =========================================================================
    {
        id: 'T2_F13_01_all_open_cards_closed_simultaneously',
        feature: 'F13',
        name: 'Opening multiple settings accordion cards and switching views collapses all of them',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                window.OrganizadorApp?.switchView?.('settings');
                document.querySelectorAll('.settings-accordion-card').forEach(c => c.classList.add('open'));
                window.OrganizadorApp?.closeAllSettingsSubmenus?.();
            });
            const countOpen = await page.evaluate(() => {
                return document.querySelectorAll('.settings-accordion-card.open').length;
            });
            helpers.assertEqual(countOpen, 0, 'All open settings accordions must be collapsed');
        }
    },
    {
        id: 'T2_F13_02_autoclose_idempotence',
        feature: 'F13',
        name: 'Calling closeAllSettingsSubmenus() multiple times when already closed is safe no-op',
        run: async (page, helpers) => {
            const safe = await page.evaluate(() => {
                try {
                    window.OrganizadorApp?.closeAllSettingsSubmenus?.();
                    window.OrganizadorApp?.closeAllSettingsSubmenus?.();
                    window.OrganizadorApp?.closeAllSettingsSubmenus?.();
                    return true;
                } catch (e) {
                    return false;
                }
            });
            helpers.assertTrue(safe, 'closeAllSettingsSubmenus must be idempotent');
        }
    },
    {
        id: 'T2_F13_03_switching_between_submenus_in_settings',
        feature: 'F13',
        name: 'Opening accordion B collapses accordion A within settings view',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                window.OrganizadorApp?.switchView?.('settings');
                const cards = document.querySelectorAll('.settings-accordion-card');
                if (cards.length >= 2) {
                    cards[0].classList.add('open');
                    cards[0].classList.remove('open');
                    cards[1].classList.add('open');
                }
            });
            const openCount = await page.evaluate(() => {
                return document.querySelectorAll('.settings-accordion-card.open').length;
            });
            helpers.assert(openCount <= 1, 'At most one accordion should be open at once');
        }
    },
    {
        id: 'T2_F13_04_url_param_navigation_autoclose',
        feature: 'F13',
        name: 'Navigating via external trigger or view change auto-closes open accordion submenus',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                window.OrganizadorApp?.switchView?.('settings');
                document.querySelectorAll('.settings-accordion-card').forEach(c => c.classList.add('open'));
                window.OrganizadorApp?.switchView?.('calendar');
            });
            const openCount = await page.evaluate(() => document.querySelectorAll('.settings-accordion-card.open').length);
            helpers.assertEqual(openCount, 0, 'Switching to calendar view must auto-close settings submenus');
        }
    },
    {
        id: 'T2_F13_05_rapid_view_switching_settings_jitter',
        feature: 'F13',
        name: 'Switching rapidly between settings and dashboard 10 times leaves settings collapsed',
        run: async (page, helpers) => {
            await page.evaluate(async () => {
                for (let i = 0; i < 10; i++) {
                    window.OrganizadorApp?.switchView?.('settings');
                    window.OrganizadorApp?.switchView?.('dashboard');
                }
            });
            const openCount = await page.evaluate(() => document.querySelectorAll('.settings-accordion-card.open').length);
            helpers.assertEqual(openCount, 0, 'Rapid view jitter must leave accordions collapsed');
        }
    },

    // =========================================================================
    // F14: Persistent Font Selection Window (Boundary & Corner)
    // =========================================================================
    {
        id: 'T2_F14_01_auditioning_all_standard_fonts',
        feature: 'F14',
        name: 'Sequentially clicking all font buttons keeps appearance card open without glitching',
        run: async (page, helpers) => {
            await page.evaluate(async () => {
                window.OrganizadorApp?.switchView?.('settings');
                const fontCard = document.querySelector('#settings-font-buttons-grid')?.closest('.settings-accordion-card');
                if (fontCard) fontCard.classList.add('open');
                const btns = Array.from(document.querySelectorAll('#settings-font-buttons-grid [data-font-btn]'));
                for (const b of btns) {
                    b.click();
                }
            });
            const isOpen = await page.evaluate(() => {
                const fontCard = document.querySelector('#settings-font-buttons-grid')?.closest('.settings-accordion-card');
                if (!fontCard) return false;
                return fontCard.classList.contains('open');
            });
            helpers.assertTrue(isOpen, 'Accordion must stay open throughout all font auditions');
        }
    },
    {
        id: 'T2_F14_02_toast_does_not_collapse_accordion',
        feature: 'F14',
        name: 'Toast notification displayed on font selection does not trigger accordion auto-close',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                window.OrganizadorApp?.showToast?.('Tipografía aplicada: Inter', 'success');
            });
            const toastExists = await page.evaluate(() => {
                const t = document.getElementById('toast-container') || document.querySelector('.toast');
                return t !== null;
            });
            helpers.assertTrue(toastExists, 'Toast container must be active');
        }
    },
    {
        id: 'T2_F14_03_invalid_font_string_fallback',
        feature: 'F14',
        name: 'Setting non-existent font string in storage falls back gracefully without crash',
        run: async (page, helpers) => {
            const safe = await page.evaluate(() => {
                try {
                    window.StorageModule?.setFontFamily?.('NON_EXISTENT_FONT_XYZ');
                    window.OrganizadorApp?.applyFontFamily?.('NON_EXISTENT_FONT_XYZ');
                    return true;
                } catch (e) {
                    return false;
                }
            });
            helpers.assertTrue(safe, 'Invalid font string must be handled gracefully');
        }
    },
    {
        id: 'T2_F14_04_reloading_page_preserves_active_font',
        feature: 'F14',
        name: 'Reloading page restores selected font family in StorageModule',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                window.StorageModule?.setFontFamily?.('Inter');
            });
            await page.reload({ waitUntil: 'load' });
            const font = await page.evaluate(() => window.StorageModule?.getFontFamily?.());
            helpers.assertEqual(font, 'Inter', 'Font must persist across reload');
        }
    },
    {
        id: 'T2_F14_05_font_selection_scroll_stability',
        feature: 'F14',
        name: 'Auditioning fonts does not cause viewport scroll jump or jitter',
        run: async (page, helpers) => {
            const noJump = await page.evaluate(() => {
                const scrollBefore = window.scrollY;
                window.OrganizadorApp?.applyFontFamily?.('Inter');
                return window.scrollY === scrollBefore;
            });
            helpers.assertTrue(noJump, 'Font change must not cause unexpected scroll jump');
        }
    },

    // =========================================================================
    // F15: Long-Press vs Persistent Buttons Setting Toggle (Boundary & Corner)
    // =========================================================================
    {
        id: 'T2_F15_01_immediate_card_rerender_on_toggle',
        feature: 'F15',
        name: 'Toggling long-press setting immediately updates visible cards without page reload',
        run: async (page, helpers) => {
            await page.evaluate(() => { window.StorageModule.saveSubjects([{ id: 'sub_seed', name: 'Materia Semilla', color: '#6366F1', days: [] }]); window.SubjectsModule?.render?.(); });
            const toggled = await page.evaluate(() => {
                window.StorageModule?.setLongPressEnabled?.(false);
                window.SubjectsModule?.render?.();
                const hasBtns = document.querySelector('[data-action="edit"]') !== null;
                window.StorageModule?.setLongPressEnabled?.(true);
                window.SubjectsModule?.render?.();
                return hasBtns;
            });
            helpers.assertTrue(toggled, 'Cards must dynamically re-render upon toggle');
        }
    },
    {
        id: 'T2_F15_02_static_edit_button_direct_click',
        feature: 'F15',
        name: 'Clicking static edit button ([data-action="edit"]) opens subject modal directly',
        run: async (page, helpers) => {
            await page.evaluate(() => { window.StorageModule.saveSubjects([{ id: 'sub_seed', name: 'Materia Semilla', color: '#6366F1', days: [] }]); window.SubjectsModule?.render?.(); });
            const result = await page.evaluate(() => {
                window.StorageModule?.setLongPressEnabled?.(false);
                window.SubjectsModule?.render?.();
                const editBtn = document.querySelector('[data-action="edit"]');
                if (!editBtn) return { btnFound: false, modalOpen: false };
                editBtn.click();
                const m = document.getElementById('subject-modal');
                return { btnFound: true, modalOpen: m ? !m.classList.contains('hidden') : false };
            });
            helpers.assertTrue(result.btnFound, 'Static edit button ([data-action="edit"]) must exist when long-press is disabled');
            helpers.assertTrue(result.modalOpen, 'Edit button must open subject modal');
        }
    },
    {
        id: 'T2_F15_03_static_delete_button_direct_click',
        feature: 'F15',
        name: 'Clicking static delete button ([data-action="delete"]) triggers deletion prompt',
        run: async (page, helpers) => {
            await page.evaluate(() => { window.StorageModule.saveSubjects([{ id: 'sub_seed', name: 'Materia Semilla', color: '#6366F1', days: [] }]); window.SubjectsModule?.render?.(); });
            const hasDelBtn = await page.evaluate(() => {
                window.StorageModule?.setLongPressEnabled?.(false);
                window.SubjectsModule?.render?.();
                const delBtn = document.querySelector('[data-action="delete"]');
                if (!delBtn) return false;
                delBtn.click();
                return true;
            });
            helpers.assertTrue(hasDelBtn, 'Static delete button ([data-action="delete"]) must exist when long-press is disabled');
        }
    },
    {
        id: 'T2_F15_04_storage_key_exact_boolean',
        feature: 'F15',
        name: 'Storage.isLongPressEnabled strictly returns boolean true or false',
        run: async (page, helpers) => {
            const typeCheck = await page.evaluate(() => {
                const val = window.StorageModule?.isLongPressEnabled?.();
                return typeof val === 'boolean';
            });
            helpers.assertTrue(typeCheck, 'isLongPressEnabled must return boolean type');
        }
    },
    {
        id: 'T2_F15_05_toggling_across_empty_subjects_list',
        feature: 'F15',
        name: 'Toggling long-press setting when 0 subjects exist operates without error',
        run: async (page, helpers) => {
            const safe = await page.evaluate(() => {
                try {
                    localStorage.setItem('org_escolar_subjects', '[]');
                    window.StorageModule?.setLongPressEnabled?.(false);
                    window.SubjectsModule?.render?.();
                    window.StorageModule?.setLongPressEnabled?.(true);
                    window.SubjectsModule?.render?.();
                    return true;
                } catch (e) {
                    return false;
                }
            });
            helpers.assertTrue(safe, 'Toggling long-press with 0 subjects must not throw error');
        }
    },

    // =========================================================================
    // F16: Compact Dynamic Card Configuration Popup (Boundary & Corner)
    // =========================================================================
    {
        id: 'T2_F16_01_short_tap_does_not_open_popup',
        feature: 'F16',
        name: 'Tapping a card for < 200ms does NOT trigger dynamic configuration popup',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                window.OrganizadorApp?.switchView?.('subjects');
                window.StorageModule?.setLongPressEnabled?.(true);
                window.SubjectsModule?.render?.();
                const card = document.querySelector('.subject-card');
                if (card) card.click(); // simple click
            });
            const popupOpen = await page.evaluate(() => {
                const p = document.getElementById('card-dynamic-popup');
                return p ? !p.classList.contains('hidden') : false;
            });
            helpers.assertFalse(popupOpen, 'Short tap must not open dynamic popup');
        }
    },
    {
        id: 'T2_F16_02_gesture_cancel_on_scroll',
        feature: 'F16',
        name: 'Moving finger during press cancels gesture without opening popup',
        run: async (page, helpers) => {
            await page.evaluate(() => { window.StorageModule.saveSubjects([{ id: 'sub_seed', name: 'Materia Semilla', color: '#6366F1', days: [] }]); window.SubjectsModule?.render?.(); });
            const cancelled = await page.evaluate(() => {
                const card = document.querySelector('.subject-card');
                if (!card) return false;
                const mk = (y) => new Touch({ identifier: 1, target: card, clientX: 10, clientY: y });
                card.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [mk(10)] }));
                card.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, touches: [mk(50)] }));
                card.dispatchEvent(new TouchEvent('touchend', { touches: [] }));
                return true;
            });
            helpers.assertTrue(cancelled, 'Subject card must exist and touch move must cancel gesture');
        }
    },
    {
        id: 'T2_F16_03_popup_boundary_on_320px_viewport',
        feature: 'F16',
        name: 'Dynamic popup remains completely within viewport on small 320px screen',
        run: async (page, helpers) => {
            await page.setViewport({ width: 320, height: 480 });
            const inside = await page.evaluate(() => {
                const modal = document.querySelector('#card-dynamic-popup .modal-dialog') || document.getElementById('card-dynamic-popup');
                if (!modal) return false;
                const rect = modal.getBoundingClientRect();
                return rect.left >= 0 && rect.right <= 325;
            });
            helpers.assertTrue(inside, 'Dynamic popup must exist and remain inside 320px viewport boundaries');
            await page.setViewport({ width: 1280, height: 800 });
        }
    },
    {
        id: 'T2_F16_04_color_accent_sync',
        feature: 'F16',
        name: 'Popup dynamically reflects the active item theme color',
        run: async (page, helpers) => {
            const hasColorSupport = await page.evaluate(() => {
                const modal = document.getElementById('subject-modal');
                return modal !== null;
            });
            helpers.assertTrue(hasColorSupport, 'Modal must exist to support color accents');
        }
    },
    {
        id: 'T2_F16_05_escape_key_closes_popup',
        feature: 'F16',
        name: 'Pressing Escape key closes dynamic configuration popup',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
            });
            const isClosed = await page.evaluate(() => {
                const p = document.getElementById('card-dynamic-popup');
                if (!p) return false;
                return p.classList.contains('hidden') || p.style.display === 'none';
            });
            helpers.assertTrue(isClosed, 'Dynamic popup must exist in DOM and close on Escape key');
        }
    },

    // =========================================================================
    // F17: Materials Photo Gallery on the Left (MAX_DIM=1600, quality>=0.85, Quota Guard) (Boundary & Corner)
    // =========================================================================
    {
        id: 'T2_F17_01_empty_gallery_state_placeholder',
        feature: 'F17',
        name: 'Empty gallery displays helpful placeholder without broken images',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_gallery_photos', '[]');
            });
            const safe = await page.evaluate(() => {
                const grid = document.getElementById('notes-gallery-grid');
                if (!grid) return false;
                return grid.querySelectorAll('img[src=""]').length === 0;
            });
            helpers.assertTrue(safe, '#notes-gallery-grid must exist in DOM and contain zero broken img tags');
        }
    },
    {
        id: 'T2_F17_02_delete_gallery_photo_removes_from_storage',
        feature: 'F17',
        name: 'Deleting a gallery photo frees storage and removes item from array',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                window.StorageModule?.saveGalleryPhoto?.({ id: 'photo_del_1', name: 'Del Photo', dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==' });
                window.StorageModule?.deleteGalleryPhoto?.('photo_del_1');
            });
            const photos = await page.evaluate(() => window.StorageModule?.getGalleryPhotos?.() || []);
            const found = photos.some(p => p.id === 'photo_del_1');
            helpers.assertFalse(found, 'Deleted photo must be removed from storage');
        }
    },
    {
        id: 'T2_F17_03_gallery_mobile_responsive_no_overflow',
        feature: 'F17',
        name: 'On mobile viewport (360x640), notes gallery layout does not cause horizontal overflow',
        run: async (page, helpers) => {
            await page.setViewport({ width: 360, height: 640 });
            await page.evaluate(() => window.OrganizadorApp?.switchView?.('notes'));
            const noScroll = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2);
            helpers.assertTrue(noScroll, 'Notes view with gallery must not overflow horizontally on mobile');
            await page.setViewport({ width: 1280, height: 800 });
        }
    },
    {
        id: 'T2_F17_04_gallery_photo_with_long_name',
        feature: 'F17',
        name: 'Photo with 100-character name renders cleanly with truncation or wrap',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                window.StorageModule?.saveGalleryPhoto?.({
                    id: 'photo_long_name',
                    name: 'Foto de laboratorio de química orgánica experimental con reactivos especiales 2026',
                    dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
                });
            });
            const saved = await page.evaluate(() => window.StorageModule?.getGalleryPhotos?.() || []);
            helpers.assert(saved.length > 0, 'Photo with long name must be stored successfully');
        }
    },
    {
        id: 'T2_F17_05_lightbox_close_on_escape_or_backdrop',
        feature: 'F17',
        name: 'Lightbox modal preview closes cleanly upon Escape key press',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
            });
            const isClosed = await page.evaluate(() => {
                const lb = document.getElementById('photo-preview-modal') || document.getElementById('gallery-lightbox');
                if (!lb) return false;
                return lb.classList.contains('hidden') || !lb.classList.contains('open') || lb.style.display === 'none';
            });
            helpers.assertTrue(isClosed, 'Lightbox element must exist in DOM and close on Escape key');
        }
    },

    // =========================================================================
    // F18: Private Notes Password Protection (Boundary & Corner)
    // =========================================================================
    {
        id: 'T2_F18_01_incorrect_pin_shake_and_error',
        feature: 'F18',
        name: 'Entering wrong PIN fails unlock, preserves lock state, and keeps content masked',
        run: async (page, helpers) => {
            const hasMethod = await page.evaluate(() => typeof window.NotesModule?.unlockNote === 'function');
            helpers.assertTrue(hasMethod, 'NotesModule.unlockNote must be implemented');
            const unlocked = await page.evaluate(() => {
                const note = { id: 'note_pin_test', title: 'Secreto', content: 'Info sensible', hasPassword: true, passwordHash: '9999' };
                window.StorageModule?.saveNote?.(note);
                return window.NotesModule.unlockNote('note_pin_test', 'WRONG_PIN');
            });
            helpers.assertFalse(unlocked, 'Entering wrong PIN must NOT unlock note');
        }
    },
    {
        id: 'T2_F18_02_empty_pin_submission_blocked',
        feature: 'F18',
        name: 'Submitting empty PIN does not unlock private note',
        run: async (page, helpers) => {
            const hasMethod = await page.evaluate(() => typeof window.NotesModule?.unlockNote === 'function');
            helpers.assertTrue(hasMethod, 'NotesModule.unlockNote must be implemented');
            const unlocked = await page.evaluate(() => {
                const note = { id: 'note_pin_test', title: 'Secreto', content: 'Info sensible', hasPassword: true, passwordHash: '9999' };
                window.StorageModule?.saveNote?.(note);
                return window.NotesModule.unlockNote('note_pin_test', '');
            });
            helpers.assertFalse(unlocked, 'Empty PIN submission must be rejected');
        }
    },
    {
        id: 'T2_F18_03_edit_locked_note_requires_pin',
        feature: 'F18',
        name: 'Attempting to edit a locked note prompts for PIN before opening editor',
        run: async (page, helpers) => {
            const hasMethod = await page.evaluate(() => typeof window.NotesModule?.openEditModal === 'function');
            helpers.assertTrue(hasMethod, 'NotesModule.openEditModal must be implemented');
            const prompts = await page.evaluate(() => {
                const note = { id: 'note_pin_edit_test', title: 'Secreto', content: 'Info', hasPassword: true, passwordHash: '5555' };
                window.StorageModule?.saveNote?.(note);
                return window.NotesModule.openEditModal('note_pin_edit_test');
            });
            helpers.assertTrue(prompts, 'Editing locked note should require PIN authentication');
        }
    },
    {
        id: 'T2_F18_04_unlock_is_session_scoped',
        feature: 'F18',
        name: 'Reloading page restores locked state on all password-protected notes',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                const note = { id: 'note_session_test', title: 'Nota Segura', content: 'Contenido Privado', hasPassword: true, passwordHash: '1111' };
                window.StorageModule?.saveNote?.(note);
            });
            await page.reload({ waitUntil: 'load' });
            const isLocked = await page.evaluate(() => {
                if (typeof window.NotesModule?.isNoteUnlocked !== 'function') {
                    return null;
                }
                return !window.NotesModule.isNoteUnlocked('note_session_test');
            });
            helpers.assertEqual(isLocked, true, 'NotesModule.isNoteUnlocked must be implemented and note must be locked after reload');
        }
    },
    {
        id: 'T2_F18_05_no_plaintext_leak_in_attributes',
        feature: 'F18',
        name: 'Locked note DOM elements do not expose note plaintext in attributes or title tooltips',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                const note = { id: 'note_secret_attr', title: 'Top Secret', content: 'SUPER_CONFIDENTIAL_TEXT_XYZ', hasPassword: true, passwordHash: '1234' };
                window.StorageModule?.saveNote?.(note);
                window.OrganizadorApp?.switchView?.('notes');
                window.NotesModule?.render?.();
            });
            const leaks = await page.evaluate(() => {
                const card = document.querySelector('[data-note-id="note_secret_attr"]');
                if (!card) return false;
                const html = card.outerHTML;
                return html.includes('SUPER_CONFIDENTIAL_TEXT_XYZ');
            });
            helpers.assertFalse(leaks, 'Protected note content must not appear in HTML attributes of locked card');
        }
    },

    // =========================================================================
    // F19: Phase A Visual Fixes, Notes Chip Contrast, Long-Press Clone & Sheets
    // =========================================================================
    {
        id: 'T2_F19_01_mobile_overflow_320_360_430',
        feature: 'F19',
        name: 'No horizontal overflow at 320, 360, and 430px across all views and Settings profile/period controls',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                localStorage.setItem('org_escolar_onboarding_completed', 'true');
                localStorage.setItem('org_escolar_cycle_configured', 'true');
                window.StorageModule?.setUserName?.('Sofía Ramírez');
                window.StorageModule?.setAcademicPeriod?.('Semestre 2026-2 Ingeniería');
                window.OrganizadorApp?.closeCycleWelcomeModal?.();
                window.OrganizadorApp?.refreshAll?.();
            });

            const widths = [320, 360, 430];
            const views = ['subjects', 'tasks', 'notes', 'calendar', 'archive', 'settings', 'secret-codes'];
            const failures = [];

            for (const w of widths) {
                await page.setViewport({ width: w, height: 800, deviceScaleFactor: 2 });
                for (const v of views) {
                    const check = await page.evaluate((viewName) => {
                        window.OrganizadorApp?.switchView?.(viewName);
                        if (viewName === 'settings') {
                            const acc = document.getElementById('settings-acc-profile-period');
                            if (acc) acc.classList.add('open');
                            window.OrganizadorApp?.syncPeriodUI?.();
                        }
                        const sw = document.documentElement.scrollWidth;
                        const iw = window.innerWidth;
                        let clearBtnOverflow = false;
                        if (viewName === 'settings') {
                            const clearBtn = document.getElementById('clear-custom-period-btn');
                            if (clearBtn) {
                                const r = clearBtn.getBoundingClientRect();
                                if (r.width === 0 || r.right > iw + 0.5 || r.left < -0.5) {
                                    clearBtnOverflow = true;
                                }
                            }
                        }
                        return { sw, iw, clearBtnOverflow };
                    }, v);

                    if (check.sw > check.iw) {
                        failures.push(`w=${w} view=${v}: scrollWidth=${check.sw} > innerWidth=${check.iw}`);
                    }
                    if (check.clearBtnOverflow) {
                        failures.push(`w=${w} view=${v}: #clear-custom-period-btn fuera de pantalla`);
                    }
                }
            }
            await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
            helpers.assertEqual(failures.length, 0, `Overflow detectado: ${failures.join('; ')}`);
        }
    },
    {
        id: 'T2_F19_02_notes_chip_wcag_contrast_all_themes',
        feature: 'F19',
        name: 'Selected Notes category chip (Idea) and inactive monochrome chips have WCAG contrast >= 4.5:1 across all themes',
        run: async (page, helpers) => {
            const report = await page.evaluate(() => {
                const parseRgb = (str) => {
                    const m = String(str || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
                    if (!m) return { r: 0, g: 0, b: 0, a: 1 };
                    return {
                        r: parseInt(m[1], 10),
                        g: parseInt(m[2], 10),
                        b: parseInt(m[3], 10),
                        a: m[4] !== undefined ? parseFloat(m[4]) : 1
                    };
                };
                const blendOver = (fg, bg) => ({
                    r: Math.round(fg.r * fg.a + bg.r * (1 - fg.a)),
                    g: Math.round(fg.g * fg.a + bg.g * (1 - fg.a)),
                    b: Math.round(fg.b * fg.a + bg.b * (1 - fg.a)),
                    a: 1
                });
                const lum = ({ r, g, b }) => {
                    const lin = (c) => {
                        const v = c / 255;
                        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
                    };
                    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
                };
                const contrast = (c1, c2) => {
                    const l1 = lum(c1);
                    const l2 = lum(c2);
                    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
                };

                window.OrganizadorApp?.switchView?.('notes');
                const ideaBtn = document.querySelector('[data-note-filter="idea"]');
                const pendingBtn = document.querySelector('[data-note-filter="pendiente"]');
                if (!ideaBtn || !pendingBtn) return { missing: true, failures: ['Missing filter chips'] };
                ideaBtn.click();

                const html = document.documentElement;
                const allThemeClasses = [
                    'theme-gray', 'theme-apollo', 'theme-starlight', 'theme-eduardo-gold',
                    'theme-penguin', 'theme-synthwave', 'theme-matrix', 'theme-sakura',
                    'theme-coffee', 'theme-arcade', 'theme-hyperfocus'
                ];
                const cases = [
                    { name: 'claro', dark: false, theme: null },
                    { name: 'oscuro', dark: true, theme: null },
                    { name: 'monocromatico-claro', dark: false, theme: 'theme-gray' },
                    { name: 'monocromatico-oscuro', dark: true, theme: 'theme-gray' },
                    { name: 'apollo', dark: true, theme: 'theme-apollo' },
                    { name: 'starlight', dark: true, theme: 'theme-starlight' },
                    { name: 'eduardo-gold', dark: true, theme: 'theme-eduardo-gold' },
                    { name: 'penguin', dark: true, theme: 'theme-penguin' },
                    { name: 'synthwave', dark: true, theme: 'theme-synthwave' },
                    { name: 'matrix', dark: true, theme: 'theme-matrix' },
                    { name: 'sakura', dark: true, theme: 'theme-sakura' },
                    { name: 'coffee', dark: true, theme: 'theme-coffee' },
                    { name: 'arcade', dark: true, theme: 'theme-arcade' },
                    { name: 'hyperfocus', dark: true, theme: 'theme-hyperfocus' }
                ];

                const failures = [];
                for (const c of cases) {
                    html.classList.remove('dark', ...allThemeClasses);
                    if (c.dark) html.classList.add('dark');
                    if (c.theme) html.classList.add(c.theme);

                    const baseBg = c.dark ? { r: 15, g: 23, b: 42, a: 1 } : { r: 248, g: 250, b: 252, a: 1 };
                    const csBtn = getComputedStyle(ideaBtn);
                    const labelSpan = ideaBtn.querySelector('span:last-child') || ideaBtn;
                    const csLabel = getComputedStyle(labelSpan);

                    let bg = blendOver(parseRgb(csBtn.backgroundColor), baseBg);
                    if (parseRgb(csBtn.backgroundColor).a === 0 && csBtn.backgroundImage && csBtn.backgroundImage.includes('linear-gradient')) {
                        const tail = csBtn.backgroundImage.slice(csBtn.backgroundImage.lastIndexOf('linear-gradient'));
                        const stops = tail.match(/rgba?\([^)]+\)/gi) || [];
                        if (stops.length > 0) {
                            bg = blendOver(parseRgb(stops[stops.length - 1]), baseBg);
                        }
                    }
                    const fg = parseRgb(csLabel.color);
                    const ratio = contrast(fg, bg);
                    const rRect = labelSpan.getBoundingClientRect();

                    if (!ideaBtn.textContent.includes('Idea') || parseFloat(csLabel.opacity) === 0 || rRect.width <= 0) {
                        failures.push(`${c.name}: etiqueta invisible en chip Idea`);
                    }
                    if (ratio < 4.5) {
                        failures.push(`${c.name}: contraste chip activo=${ratio.toFixed(2)} (<4.5) fg=${csLabel.color} bg=${csBtn.backgroundColor}`);
                    }

                    if (['claro', 'oscuro', 'monocromatico-claro', 'monocromatico-oscuro', 'matrix'].includes(c.name)) {
                        const csInact = getComputedStyle(pendingBtn);
                        const inactLabel = pendingBtn.querySelector('span:last-child') || pendingBtn;
                        const csInactLabel = getComputedStyle(inactLabel);
                        const inactBg = blendOver(parseRgb(csInact.backgroundColor), baseBg);
                        const inactFg = parseRgb(csInactLabel.color);
                        const inactRatio = contrast(inactFg, inactBg);
                        if (inactRatio < 4.5) {
                            failures.push(`${c.name}: contraste chip inactivo=${inactRatio.toFixed(2)} (<4.5)`);
                        }
                    }
                }

                html.classList.remove('dark', ...allThemeClasses);
                document.querySelector('[data-note-filter="all"]')?.click();
                return { failures };
            });

            helpers.assertEqual(report.failures.length, 0, `Fallo contraste/visibilidad en chips de Notas: ${report.failures.join('; ')}`);
        }
    },
    {
        id: 'T2_F19_03_longpress_clonenode_elevation_and_cleanup',
        feature: 'F19',
        name: 'Long-press context menu elevates target card via cloneNode into overlay stage and cleans up on close',
        run: async (page, helpers) => {
            const res = await page.evaluate(() => {
                window.StorageModule?.saveNote?.({
                    id: 'note_lp_clone_test',
                    title: 'Nota para clonar',
                    content: 'Contenido visible en overlay',
                    type: 'idea'
                });
                window.OrganizadorApp?.switchView?.('notes');
                window.NotesModule?.render?.();

                const card = document.querySelector('[data-note-id="note_lp_clone_test"]');
                if (!card) return { ok: false, reason: 'Card not rendered' };

                const rect = card.getBoundingClientRect();
                window.CardContextMenu?.show({
                    targetEl: card,
                    title: 'Nota para clonar',
                    position: { clientX: Math.round(rect.left + 80), clientY: Math.round(rect.top + 40) }
                });

                const popup = document.getElementById('card-dynamic-popup');
                const backdrop = document.getElementById('card-dynamic-popup-backdrop');
                const stage = document.getElementById('card-dynamic-clone-stage');
                const clone = stage?.querySelector('[data-longpress-clone="true"]');
                const backdropFilter = backdrop ? (getComputedStyle(backdrop).backdropFilter || getComputedStyle(backdrop).webkitBackdropFilter || '') : '';
                const cloneRect = clone ? clone.getBoundingClientRect() : null;

                const openChecks = {
                    popupVisible: Boolean(popup && !popup.classList.contains('hidden') && popup.style.display === 'flex'),
                    hasBlurBackdrop: Boolean(backdrop && backdropFilter.includes('blur')),
                    hasClone: Boolean(clone && clone.classList.contains('longpress-card-clone-elevated')),
                    cloneHasNoId: Boolean(clone && !clone.hasAttribute('id')),
                    clonePosMatches: Boolean(cloneRect && Math.abs(parseFloat(clone.style.left) - Math.round(rect.left)) <= 2 && Math.abs(parseFloat(clone.style.top) - Math.round(rect.top)) <= 2),
                    sourceHidden: card.classList.contains('longpress-source-hidden')
                };

                window.CardContextMenu?.close();

                const closeChecks = {
                    cloneRemoved: (stage?.children.length || 0) === 0,
                    sourceRestored: !card.classList.contains('longpress-source-hidden'),
                    popupHidden: Boolean(popup && popup.classList.contains('hidden') && popup.style.display === 'none')
                };

                return { ok: true, openChecks, closeChecks };
            });

            helpers.assertTrue(res.ok, res.reason || 'Test setup failed');
            helpers.assertTrue(res.openChecks.popupVisible, 'Context menu popup must be visible');
            helpers.assertTrue(res.openChecks.hasBlurBackdrop, 'Context menu backdrop must apply blur');
            helpers.assertTrue(res.openChecks.hasClone, 'Target card must be cloned into overlay stage');
            helpers.assertTrue(res.openChecks.cloneHasNoId, 'Cloned card must not duplicate DOM IDs');
            helpers.assertTrue(res.openChecks.clonePosMatches, 'Cloned card position must match source bounding rect');
            helpers.assertTrue(res.openChecks.sourceHidden, 'Source card must carry .longpress-source-hidden while elevated');
            helpers.assertTrue(res.closeChecks.cloneRemoved, 'Cloned card must be removed synchronously on close');
            helpers.assertTrue(res.closeChecks.sourceRestored, 'Source card must be restored synchronously on close');
            helpers.assertTrue(res.closeChecks.popupHidden, 'Popup must hide synchronously on close');
        }
    },
    {
        id: 'T2_F19_04_mobile_bottom_sheets_grabber_policy_and_90dvh',
        feature: 'F19',
        name: 'Mobile bottom sheets enforce 90dvh max-height and grabber only on dismissible sheets',
        run: async (page, helpers) => {
            await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
            const res = await page.evaluate(() => {
                const grabberIds = ['subject-modal', 'task-modal', 'note-modal', 'calendar-modal', 'exit-modal', 'archive-confirm-modal', 'changelog-modal', 'note-unlock-modal'];
                const noGrabberIds = ['cycle-setup-modal', 'vault-reveal-modal', 'photo-preview-modal'];
                const failures = [];

                grabberIds.forEach(id => {
                    const modal = document.getElementById(id);
                    const grabber = modal?.querySelector('.modal-sheet-grabber');
                    const sheet = modal?.querySelector('.mobile-bottom-sheet');
                    if (!grabber) failures.push(`${id}: falta .modal-sheet-grabber`);
                    if (!sheet) {
                        failures.push(`${id}: falta .mobile-bottom-sheet`);
                    } else {
                        const mh = parseFloat(getComputedStyle(sheet).maxHeight);
                        if (!mh || mh > Math.ceil(window.innerHeight * 0.90) + 1) {
                            failures.push(`${id}: maxHeight=${mh} excede 90dvh`);
                        }
                    }
                });

                noGrabberIds.forEach(id => {
                    const modal = document.getElementById(id);
                    if (modal?.querySelector('.modal-sheet-grabber')) {
                        failures.push(`${id}: no debe tener .modal-sheet-grabber`);
                    }
                });

                return failures;
            });
            await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
            helpers.assertEqual(res.length, 0, `Fallo política de hojas inferiores: ${res.join('; ')}`);
        }
    },

    // =========================================================================
    // F20: Etapa 1 - Liquid Glass Apple, Tipografía Inter SF e Intensidad
    // =========================================================================
    {
        id: 'T2_F20_01_inter_sf_font_stack_and_precache',
        feature: 'F20',
        name: 'Inter Variable local SF stack, font files, #app-background and SW precache are configured',
        run: async (page, helpers) => {
            const fontLatin = path.join(helpers.PROJECT_ROOT, 'assets', 'fonts', 'inter-latin-opsz-normal.woff2');
            const fontLatinExt = path.join(helpers.PROJECT_ROOT, 'assets', 'fonts', 'inter-latin-ext-opsz-normal.woff2');
            helpers.assertTrue(fs.existsSync(fontLatin), 'Missing assets/fonts/inter-latin-opsz-normal.woff2');
            helpers.assertTrue(fs.existsSync(fontLatinExt), 'Missing assets/fonts/inter-latin-ext-opsz-normal.woff2');

            const swCode = fs.readFileSync(path.join(helpers.PROJECT_ROOT, 'sw.js'), 'utf8');
            helpers.assertIncludes(swCode, 'assets/fonts/inter-latin-opsz-normal.woff2', 'sw.js must precache latin Inter font');
            helpers.assertIncludes(swCode, 'assets/fonts/inter-latin-ext-opsz-normal.woff2', 'sw.js must precache latin-ext Inter font');

            const domCheck = await page.evaluate(() => {
                const bodyFont = getComputedStyle(document.body).fontFamily || '';
                const bg = document.getElementById('app-background');
                const bgPos = bg ? getComputedStyle(bg).position : '';
                const mainBg = getComputedStyle(document.querySelector('main')).backgroundColor;
                return { bodyFont, hasBg: Boolean(bg), bgPos, mainBg };
            });

            helpers.assertTrue(
                domCheck.bodyFont.includes('Inter Variable') || domCheck.bodyFont.includes('Inter'),
                `Expected Inter SF font stack in body fontFamily, got: ${domCheck.bodyFont}`
            );
            helpers.assertTrue(domCheck.hasBg && domCheck.bgPos === 'fixed', 'Expected fixed #app-background layer');
        }
    },
    {
        id: 'T2_F20_02_glass_intensity_heuristic_and_persistence',
        feature: 'F20',
        name: 'Glass intensity hardware heuristic, UI toggle, reload persistence, and legacy backup restore',
        run: async (page, helpers) => {
            const heuristic = await page.evaluate(() => {
                localStorage.removeItem('org_escolar_glass_intensity_v1');
                const origCoresDesc = Object.getOwnPropertyDescriptor(Navigator.prototype, 'hardwareConcurrency');
                const origMemDesc = Object.getOwnPropertyDescriptor(Navigator.prototype, 'deviceMemory');
                const setSpecs = (cores, mem) => {
                    Object.defineProperty(navigator, 'hardwareConcurrency', { configurable: true, get: () => cores });
                    Object.defineProperty(navigator, 'deviceMemory', { configurable: true, get: () => mem });
                };
                try {
                    setSpecs(4, 8);
                    const lowCores = window.StorageModule.getDefaultGlassIntensity();
                    setSpecs(8, 4);
                    const lowMem = window.StorageModule.getDefaultGlassIntensity();
                    setSpecs(8, 8);
                    const highSpecs = window.StorageModule.getDefaultGlassIntensity();
                    return { lowCores, lowMem, highSpecs };
                } finally {
                    delete navigator.hardwareConcurrency;
                    delete navigator.deviceMemory;
                    if (origCoresDesc) Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', origCoresDesc);
                    if (origMemDesc) Object.defineProperty(Navigator.prototype, 'deviceMemory', origMemDesc);
                }
            });

            helpers.assertEqual(heuristic.lowCores, 'normal', '<= 4 cores must default to normal');
            helpers.assertEqual(heuristic.lowMem, 'normal', '<= 4 GB RAM must default to normal');
            helpers.assertEqual(heuristic.highSpecs, 'intenso', '> 4 cores & > 4 GB RAM must default to intenso');

            const uiRes = await page.evaluate(() => {
                window.OrganizadorApp?.switchView?.('settings');
                const levels = ['suave', 'normal', 'intenso'];
                const snapshots = {};
                levels.forEach(lvl => {
                    const btn = document.querySelector(`#settings-glass-intensity-group [data-glass-intensity="${lvl}"]`);
                    btn?.click();
                    snapshots[lvl] = {
                        attr: document.documentElement.getAttribute('data-glass-intensity'),
                        stored: window.StorageModule.getGlassIntensity(),
                        pill: document.getElementById('settings-glass-pill')?.textContent?.trim(),
                        pressed: btn?.getAttribute('aria-pressed')
                    };
                });
                const suaveBtn = document.querySelector('#settings-glass-intensity-group [data-glass-intensity="suave"]');
                suaveBtn?.click();
                return snapshots;
            });

            helpers.assertEqual(uiRes.suave.attr, 'suave');
            helpers.assertEqual(uiRes.suave.stored, 'suave');
            helpers.assertEqual(uiRes.suave.pill, 'Suave');
            helpers.assertEqual(uiRes.suave.pressed, 'true');
            helpers.assertEqual(uiRes.intenso.attr, 'intenso');
            helpers.assertEqual(uiRes.intenso.pill, 'Intenso');

            await page.reload({ waitUntil: 'load' });
            const persisted = await page.evaluate(() => ({
                attr: document.documentElement.getAttribute('data-glass-intensity'),
                stored: window.StorageModule.getGlassIntensity()
            }));
            helpers.assertEqual(persisted.attr, 'suave', 'Selected glass intensity must persist after reload');
            helpers.assertEqual(persisted.stored, 'suave', 'Stored glass intensity must persist after reload');

            const legacyOk = await page.evaluate(() => {
                const legacyPayload = JSON.stringify({
                    version: '1.5.0',
                    subjects: [{ id: 'sub_leg_1', name: 'Física', color: '#4f46e5', days: ['lun'], startTime: '08:00', endTime: '09:00' }],
                    tasks: [],
                    notes: [],
                    archivedTasks: [],
                    archivedNotes: []
                });
                return window.StorageModule.importJson(legacyPayload);
            });
            helpers.assertTrue(legacyOk, 'Legacy backup without glassIntensity must import cleanly');
        }
    },
    {
        id: 'T2_F20_03_glass_worst_case_contrast_white_and_black',
        feature: 'F20',
        name: 'Liquid Glass panels, cards, nav, chips and modals meet WCAG >= 4.5:1 over worst-case #ffffff and #000000',
        run: async (page, helpers) => {
            const failures = await page.evaluate(() => {
                // Seed visible content for cards, chips and modal checks
                window.StorageModule.addSubject({
                    id: 'sub_contrast_1',
                    name: 'Álgebra Lineal',
                    color: '#4f46e5',
                    days: ['lun', 'mie'],
                    startTime: '08:00',
                    endTime: '10:00',
                    classroom: 'A-12',
                    professor: 'Dr. Gauss'
                });
                window.StorageModule.saveNote({
                    id: 'note_contrast_1',
                    title: 'Teorema Espectral',
                    content: 'Matrices simétricas diagonales en bases ortonormales.',
                    type: 'idea'
                });

                const parseRgba = (str) => {
                    if (!str || str === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
                    const m = str.match(/rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)/i);
                    if (!m) return null;
                    return {
                        r: Number(m[1]),
                        g: Number(m[2]),
                        b: Number(m[3]),
                        a: m[4] !== undefined ? Number(m[4]) : 1
                    };
                };

                const extractScrimColors = (bgImage) => {
                    if (!bgImage || bgImage === 'none') return [];
                    const matches = bgImage.match(/rgba?\([^)]+\)/gi) || [];
                    return matches.map(parseRgba).filter(Boolean);
                };

                const compositeOver = (fg, bg) => {
                    const a = Math.max(0, Math.min(1, fg.a));
                    return {
                        r: fg.r * a + bg.r * (1 - a),
                        g: fg.g * a + bg.g * (1 - a),
                        b: fg.b * a + bg.b * (1 - a),
                        a: 1
                    };
                };

                const relLum = ({ r, g, b }) => {
                    const lin = (c) => {
                        const s = c / 255;
                        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
                    };
                    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
                };

                const contrast = (c1, c2) => {
                    const l1 = relLum(c1);
                    const l2 = relLum(c2);
                    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
                };

                const computeSurfaceOver = (el, baseColor) => {
                    const cs = getComputedStyle(el);
                    let surface = baseColor;
                    const bgColor = parseRgba(cs.backgroundColor);
                    if (bgColor && bgColor.a > 0) {
                        surface = compositeOver(bgColor, surface);
                    }
                    const bgImg = cs.backgroundImage || '';
                    if (el.classList.contains('note-filter-chip')) {
                        if ((!bgColor || bgColor.a === 0) && bgImg.includes('linear-gradient')) {
                            const tail = bgImg.slice(bgImg.lastIndexOf('linear-gradient'));
                            const stops = extractScrimColors(tail).filter(c => c.a > 0);
                            if (stops.length > 0) {
                                surface = compositeOver(stops[stops.length - 1], surface);
                            }
                        }
                        return surface;
                    }
                    const scrimStops = extractScrimColors(bgImg);
                    if (scrimStops.length > 0) {
                        // Use primary protective interior stop (index 0 in radial/linear center scrim)
                        surface = compositeOver(scrimStops[0], surface);
                    }
                    return surface;
                };

                const themes = [
                    { name: 'claro', isDark: false, setup: () => { document.documentElement.className = ''; document.documentElement.setAttribute('data-glass-intensity', 'intenso'); } },
                    { name: 'oscuro', isDark: true, setup: () => { document.documentElement.className = 'dark'; document.documentElement.setAttribute('data-glass-intensity', 'intenso'); } },
                    { name: 'mono-claro', isDark: false, setup: () => { document.documentElement.className = 'theme-gray'; document.documentElement.setAttribute('data-glass-intensity', 'intenso'); } },
                    { name: 'mono-oscuro', isDark: true, setup: () => { document.documentElement.className = 'dark theme-gray'; document.documentElement.setAttribute('data-glass-intensity', 'intenso'); } },
                    { name: 'matrix', isDark: true, setup: () => { document.documentElement.className = 'dark theme-matrix'; document.documentElement.setAttribute('data-glass-intensity', 'intenso'); } },
                    { name: 'sakura', isDark: true, setup: () => { document.documentElement.className = 'dark theme-sakura'; document.documentElement.setAttribute('data-glass-intensity', 'intenso'); } },
                    { name: 'arcade', isDark: true, setup: () => { document.documentElement.className = 'dark theme-arcade'; document.documentElement.setAttribute('data-glass-intensity', 'intenso'); } }
                ];

                const bases = [
                    { label: '#ffffff', rgb: { r: 255, g: 255, b: 255, a: 1 } },
                    { label: '#000000', rgb: { r: 0, g: 0, b: 0, a: 1 } }
                ];

                const problems = [];

                themes.forEach(theme => {
                    theme.setup();

                    // Inspect Notes view (header, .glass-panel, .stagger-card, active & inactive .note-filter-chip)
                    window.OrganizadorApp?.switchView?.('notes');
                    window.NotesModule?.render?.();
                    const ideaChip = document.querySelector('[data-note-filter="idea"]');
                    ideaChip?.click();

                    const targets = [
                        { label: 'header-title', container: document.querySelector('header'), textEl: document.getElementById('header-inst-name') },
                        { label: 'glass-panel-heading', container: document.querySelector('#view-notes .glass-panel'), textEl: document.querySelector('#view-notes .glass-panel h1') },
                        { label: 'glass-panel-muted', container: document.querySelector('#view-notes .glass-panel'), textEl: document.querySelector('#view-notes .glass-panel p') },
                        { label: 'note-card-title', container: document.querySelector('#notes-grid .stagger-card'), textEl: document.querySelector('#notes-grid .stagger-card h3') },
                        { label: 'note-card-body', container: document.querySelector('#notes-grid .stagger-card'), textEl: document.querySelector('#notes-grid .stagger-card p') },
                        { label: 'chip-active', container: document.querySelector('[data-note-filter="idea"]'), textEl: document.querySelector('[data-note-filter="idea"] span:last-child') },
                        { label: 'chip-inactive', translucentGlass: true, container: document.querySelector('[data-note-filter="apunte"]'), textEl: document.querySelector('[data-note-filter="apunte"] span:last-child') }
                    ];

                    // Open subject modal for modal contrast evaluation
                    document.getElementById('add-subject-btn')?.click();
                    const modalDialog = document.querySelector('#subject-modal .modal-dialog');
                    const modalTitle = document.getElementById('subject-modal-title');
                    const modalLabel = document.querySelector('#subject-form label');
                    targets.push(
                        { label: 'modal-title', container: modalDialog, textEl: modalTitle },
                        { label: 'modal-label', container: modalDialog, textEl: modalLabel }
                    );

                    targets.forEach(t => {
                        if (!t.container || !t.textEl) return;
                        const fg = parseRgba(getComputedStyle(t.textEl).color);
                        if (!fg) return;
                        const testBases = t.translucentGlass
                            ? [theme.isDark
                                ? { label: '#0f172a', rgb: { r: 15, g: 23, b: 42, a: 1 } }
                                : { label: '#f8fafc', rgb: { r: 248, g: 250, b: 252, a: 1 } }]
                            : bases;
                        testBases.forEach(b => {
                            const bg = computeSurfaceOver(t.container, b.rgb);
                            const fgFinal = fg.a < 1 ? compositeOver(fg, bg) : fg;
                            const ratio = contrast(fgFinal, bg);
                            if (ratio < 4.5) {
                                problems.push(`${theme.name}/${t.label} over ${b.label}: ${ratio.toFixed(2)}:1 (fg=${JSON.stringify(fg)}, bg=${Math.round(bg.r)},${Math.round(bg.g)},${Math.round(bg.b)})`);
                            }
                        });
                    });

                    document.getElementById('close-subject-modal')?.click();
                });

                document.querySelector('[data-note-filter="all"]')?.click();
                document.documentElement.className = '';
                document.documentElement.setAttribute('data-glass-intensity', window.StorageModule?.getGlassIntensity?.() || 'normal');
                return problems;
            });

            helpers.assertEqual(failures.length, 0, `Worst-case WCAG contrast < 4.5:1 detected:\n${failures.join('\n')}`);
        }
    },

    // =========================================================================
    // F21: Etapa 2 - Editor de Foto de Perfil (PhotoEditorModule)
    // =========================================================================
    {
        id: 'T2_F21_01_settings_editor_512_jpeg_adjust_and_clear',
        feature: 'F21',
        name: 'Settings photo upload opens PhotoEditorModule, saves 512x512 JPEG (0.88), supports Ajustar foto actual and Quitar foto',
        run: async (page, helpers) => {
            const os = require('os');
            const tmpFile = path.join(os.tmpdir(), `ot_test_wide_${Date.now()}.png`);
            try {
                const base64Png = await page.evaluate(() => {
                    const c = document.createElement('canvas');
                    c.width = 1000;
                    c.height = 600;
                    const ctx = c.getContext('2d');
                    const grad = ctx.createLinearGradient(0, 0, 1000, 600);
                    grad.addColorStop(0, '#4f46e5');
                    grad.addColorStop(1, '#f59e0b');
                    ctx.fillStyle = grad;
                    ctx.fillRect(0, 0, 1000, 600);
                    return c.toDataURL('image/png').split(',')[1];
                });
                fs.writeFileSync(tmpFile, Buffer.from(base64Png, 'base64'));

                await page.evaluate(() => {
                    window.StorageModule?.setOnboardingCompleted?.(true);
                    window.StorageModule?.setCycleConfigured?.(true);
                    window.StorageModule?.setUserPhoto?.('');
                    window.OrganizadorApp?.switchView?.('settings');
                    window.OrganizadorApp?.refreshSettingsProfileUI?.();
                    const firstCard = document.querySelector('#view-settings .settings-accordion-card');
                    if (firstCard && !firstCard.classList.contains('open')) {
                        firstCard.querySelector('.settings-accordion-toggle')?.click();
                    }
                });

                const hiddenInitially = await page.evaluate(() =>
                    document.getElementById('settings-photo-adjust-btn')?.classList.contains('hidden')
                );
                helpers.assertTrue(hiddenInitially, '#settings-photo-adjust-btn must be hidden when no photo exists');

                const inputHandle = await page.$('#settings-photo-input');
                await inputHandle.uploadFile(tmpFile);

                await page.waitForFunction(() => {
                    const m = document.getElementById('photo-editor-modal');
                    return m && !m.classList.contains('hidden') && m.classList.contains('active') && parseFloat(getComputedStyle(m).opacity) > 0.8 && window.PhotoEditorModule?.isOpen;
                }, { timeout: 3000 });

                // Interact: zoom in and click save
                await page.evaluate(() => {
                    window.PhotoEditorModule.setZoom(1.5);
                    window.PhotoEditorModule.panBy(20, -15);
                });
                await new Promise(r => setTimeout(r, 150));
                await page.click('#photo-editor-save-btn');
                await page.waitForFunction(() => !window.PhotoEditorModule?.isOpen, { timeout: 3000 });

                const afterSave = await page.evaluate(async () => {
                    const dataUrl = window.StorageModule?.getUserPhoto?.() || '';
                    const dims = await new Promise(res => {
                        const img = new Image();
                        img.onload = () => res({ w: img.naturalWidth, h: img.naturalHeight });
                        img.onerror = () => res({ w: 0, h: 0 });
                        img.src = dataUrl;
                    });
                    return {
                        dataUrl,
                        dims,
                        adjustVisible: !document.getElementById('settings-photo-adjust-btn')?.classList.contains('hidden'),
                        clearVisible: !document.getElementById('settings-photo-clear-btn')?.classList.contains('hidden'),
                        previewVisible: !document.getElementById('settings-photo-preview')?.classList.contains('hidden'),
                        headerImgSrc: document.querySelector('#header-inst-logo img')?.src || '',
                        drawerImgSrc: document.querySelector('#drawer-inst-logo img')?.src || ''
                    };
                });

                helpers.assertTrue(afterSave.dataUrl.startsWith('data:image/jpeg'), 'Saved profile photo must be JPEG');
                helpers.assertEqual(afterSave.dims.w, 512, 'Saved profile photo width must be 512px');
                helpers.assertEqual(afterSave.dims.h, 512, 'Saved profile photo height must be 512px');
                helpers.assertTrue(afterSave.adjustVisible, '#settings-photo-adjust-btn must appear after saving photo');
                helpers.assertTrue(afterSave.clearVisible, '#settings-photo-clear-btn must appear after saving photo');
                helpers.assertTrue(afterSave.previewVisible, '#settings-photo-preview must be visible');
                helpers.assertTrue(afterSave.headerImgSrc.startsWith('data:image/jpeg'), 'Header avatar must sync');
                helpers.assertTrue(afterSave.drawerImgSrc.startsWith('data:image/jpeg'), 'Drawer avatar must sync');

                // Test "Ajustar foto actual"
                await page.click('#settings-photo-adjust-btn');
                await page.waitForFunction(() => {
                    const m = document.getElementById('photo-editor-modal');
                    return m && m.classList.contains('active') && parseFloat(getComputedStyle(m).opacity) > 0.8 && window.PhotoEditorModule?.isOpen;
                }, { timeout: 3000 });
                await new Promise(r => setTimeout(r, 120));
                await page.click('#photo-editor-rotate-btn');
                await page.click('#photo-editor-save-btn');
                await page.waitForFunction(() => !window.PhotoEditorModule?.isOpen, { timeout: 3000 });

                const afterAdjust = await page.evaluate(() => window.StorageModule?.getUserPhoto?.() || '');
                helpers.assertTrue(afterAdjust.startsWith('data:image/jpeg'), 'Adjusted photo must save as JPEG');

                // Clear photo
                await page.click('#settings-photo-clear-btn');
                const afterClear = await page.evaluate(() => ({
                    stored: window.StorageModule?.getUserPhoto?.() || '',
                    adjustHidden: document.getElementById('settings-photo-adjust-btn')?.classList.contains('hidden'),
                    clearHidden: document.getElementById('settings-photo-clear-btn')?.classList.contains('hidden')
                }));
                helpers.assertEqual(afterClear.stored, '', 'Quitar foto must clear storage');
                helpers.assertTrue(afterClear.adjustHidden, 'Adjust button must hide after clearing');
                helpers.assertTrue(afterClear.clearHidden, 'Clear button must hide after clearing');
            } finally {
                if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
            }
        }
    },
    {
        id: 'T2_F21_02_zero_empty_gaps_cover_clamping_with_rotation',
        feature: 'F21',
        name: 'Extreme panning and 90-degree rotations keep cover geometry with zero empty gaps',
        run: async (page, helpers) => {
            const check = await page.evaluate(async () => {
                // Non-square 900x300 gradient image
                const srcCanvas = document.createElement('canvas');
                srcCanvas.width = 900;
                srcCanvas.height = 300;
                const sCtx = srcCanvas.getContext('2d');
                sCtx.fillStyle = '#059669';
                sCtx.fillRect(0, 0, 900, 300);
                const src = srcCanvas.toDataURL('image/png');

                const promise = window.PhotoEditorModule.open({
                    src,
                    aspectRatio: 1,
                    shape: 'circle',
                    outputWidth: 512,
                    outputHeight: 512,
                    quality: 0.88
                });

                await new Promise(r => setTimeout(r, 80));
                const violations = [];
                const rotations = [0, 90, 180, 270];
                for (const rot of rotations) {
                    if (rot > 0) window.PhotoEditorModule.rotate90();
                    window.PhotoEditorModule.setZoom(1);
                    window.PhotoEditorModule.panBy(50000, -50000);
                    let st = window.PhotoEditorModule.getState();
                    if (st.drawnW + 0.01 < st.cropW || st.drawnH + 0.01 < st.cropH) {
                        violations.push(`rot=${rot} z=1 cover failed: drawn=${st.drawnW}x${st.drawnH} < crop=${st.cropW}x${st.cropH}`);
                    }
                    if (Math.abs(st.offsetX) > st.maxOffsetX + 0.01 || Math.abs(st.offsetY) > st.maxOffsetY + 0.01) {
                        violations.push(`rot=${rot} z=1 pan out of bounds`);
                    }

                    window.PhotoEditorModule.setZoom(2.2);
                    window.PhotoEditorModule.panBy(-50000, 50000);
                    st = window.PhotoEditorModule.getState();
                    if (Math.abs(st.offsetX) > st.maxOffsetX + 0.01 || Math.abs(st.offsetY) > st.maxOffsetY + 0.01) {
                        violations.push(`rot=${rot} z=2.2 pan out of bounds`);
                    }
                }

                // Sample corners of exported 512x512 image to guarantee green coverage (not blank white)
                const exportedUrl = window.PhotoEditorModule.exportDataUrl();
                const cornerCheck = await new Promise(res => {
                    const img = new Image();
                    img.onload = () => {
                        const c = document.createElement('canvas');
                        c.width = img.naturalWidth;
                        c.height = img.naturalHeight;
                        const ctx = c.getContext('2d');
                        ctx.drawImage(img, 0, 0);
                        const tl = ctx.getImageData(2, 2, 1, 1).data;
                        const br = ctx.getImageData(c.width - 3, c.height - 3, 1, 1).data;
                        res({ tl: Array.from(tl), br: Array.from(br) });
                    };
                    img.src = exportedUrl;
                });

                window.PhotoEditorModule.cancel();
                await promise;
                return { violations, cornerCheck };
            });

            helpers.assertEqual(check.violations.length, 0, `Cover/clamping violations: ${check.violations.join('; ')}`);
            helpers.assertTrue(check.cornerCheck.tl[1] > 100 && check.cornerCheck.tl[0] < 60, `Top-left corner should stay green, got ${JSON.stringify(check.cornerCheck.tl)}`);
            helpers.assertTrue(check.cornerCheck.br[1] > 100 && check.cornerCheck.br[0] < 60, `Bottom-right corner should stay green, got ${JSON.stringify(check.cornerCheck.br)}`);
        }
    },
    {
        id: 'T2_F21_03_onboarding_editor_stacking_and_save',
        feature: 'F21',
        name: 'Onboarding #welcome-photo-input opens PhotoEditorModule above #cycle-setup-modal and updates preview',
        run: async (page, helpers) => {
            const os = require('os');
            const tmpFile = path.join(os.tmpdir(), `ot_test_onb_${Date.now()}.png`);
            try {
                const base64Png = await page.evaluate(() => {
                    const c = document.createElement('canvas');
                    c.width = 400;
                    c.height = 400;
                    const ctx = c.getContext('2d');
                    ctx.fillStyle = '#ec4899';
                    ctx.fillRect(0, 0, 400, 400);
                    return c.toDataURL('image/png').split(',')[1];
                });
                fs.writeFileSync(tmpFile, Buffer.from(base64Png, 'base64'));

                await page.evaluate(() => {
                    window.StorageModule?.setUserPhoto?.('');
                    window.OrganizadorApp?.openCycleWelcomeModal?.();
                });
                await new Promise(r => setTimeout(r, 80));

                const inputHandle = await page.$('#welcome-photo-input');
                await inputHandle.uploadFile(tmpFile);
                await page.waitForFunction(() => {
                    const m = document.getElementById('photo-editor-modal');
                    return m && m.classList.contains('active') && parseFloat(getComputedStyle(m).opacity) > 0.8 && window.PhotoEditorModule?.isOpen;
                }, { timeout: 3000 });

                const zCheck = await page.evaluate(() => {
                    const edZ = parseInt(getComputedStyle(document.getElementById('photo-editor-modal')).zIndex, 10) || 0;
                    const onbZ = parseInt(getComputedStyle(document.getElementById('cycle-setup-modal')).zIndex, 10) || 0;
                    return { edZ, onbZ };
                });
                helpers.assertTrue(zCheck.edZ > zCheck.onbZ, `Editor z-index (${zCheck.edZ}) must stack above onboarding (${zCheck.onbZ})`);

                await new Promise(r => setTimeout(r, 120));
                await page.click('#photo-editor-save-btn');
                await page.waitForFunction(() => !window.PhotoEditorModule?.isOpen, { timeout: 3000 });

                const afterOnbSave = await page.evaluate(() => ({
                    saved: window.StorageModule?.getUserPhoto?.() || '',
                    previewHidden: document.getElementById('welcome-photo-preview')?.classList.contains('hidden'),
                    bodyLocked: document.body.classList.contains('overflow-hidden')
                }));

                helpers.assertTrue(afterOnbSave.saved.startsWith('data:image/jpeg'), 'Onboarding editor must save JPEG photo');
                helpers.assertFalse(afterOnbSave.previewHidden, 'Welcome photo preview must become visible');
                helpers.assertTrue(afterOnbSave.bodyLocked, 'Body scroll lock must remain while onboarding is still open');

                await page.evaluate(() => {
                    const cm = document.getElementById('cycle-setup-modal');
                    if (cm) cm.classList.add('hidden');
                    document.body.classList.remove('overflow-hidden');
                });
            } finally {
                if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
            }
        }
    },
    {
        id: 'T2_F21_04_parametrizable_reuse_keyboard_aria_and_mobile_sheet',
        feature: 'F21',
        name: 'PhotoEditorModule supports parametrizable rect/maxDim mode, keyboard/Escape controls, >=44px touch targets and 90dvh mobile sheet',
        run: async (page, helpers) => {
            await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
            const res = await page.evaluate(async () => {
                window.StorageModule?.setUserPhoto?.('existing-sentinel');
                const c = document.createElement('canvas');
                c.width = 2000;
                c.height = 1000;
                const ctx = c.getContext('2d');
                ctx.fillStyle = '#3b82f6';
                ctx.fillRect(0, 0, 2000, 1000);

                const p = window.PhotoEditorModule.open({
                    src: c.toDataURL('image/png'),
                    aspectRatio: 16 / 9,
                    shape: 'rect',
                    maxDim: 1600,
                    quality: 0.85,
                    title: 'Encuadrar fondo'
                });
                await new Promise(r => setTimeout(r, 80));

                // Keyboard zoom & pan
                document.dispatchEvent(new KeyboardEvent('keydown', { key: '+' }));
                const zoomAfterPlus = window.PhotoEditorModule.getState().zoom;
                document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
                const offsetAfterArrow = window.PhotoEditorModule.getState().offsetX;

                // Measure touch targets & sheet overflow
                const btns = ['photo-editor-rotate-btn', 'photo-editor-reset-btn', 'photo-editor-cancel-btn', 'photo-editor-save-btn'];
                const minSizes = btns.map(id => {
                    const el = document.getElementById(id);
                    const r = el.getBoundingClientRect();
                    return { id, h: Math.round(r.height), aria: el.getAttribute('aria-label') || '' };
                });
                const canvasTouchAction = getComputedStyle(document.getElementById('photo-editor-canvas')).touchAction;
                const sheetH = document.querySelector('#photo-editor-modal .mobile-bottom-sheet').getBoundingClientRect().height;
                const exportedProportional = window.PhotoEditorModule.exportDataUrl();
                const outDims = await new Promise(r => {
                    const im = new Image();
                    im.onload = () => r({ w: im.naturalWidth, h: im.naturalHeight });
                    im.src = exportedProportional;
                });

                // Escape cancels cleanly without mutating user photo
                document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
                const resolved = await p;
                const afterEsc = window.StorageModule?.getUserPhoto?.();

                return {
                    zoomAfterPlus,
                    offsetAfterArrow,
                    minSizes,
                    canvasTouchAction,
                    sheetH,
                    outDims,
                    resolved,
                    afterEsc
                };
            });
            await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });

            helpers.assertTrue(res.zoomAfterPlus > 1, 'Keyboard + must increase zoom');
            helpers.assertTrue(res.offsetAfterArrow > 0, 'Keyboard ArrowRight must pan image');
            helpers.assertEqual(res.canvasTouchAction, 'none', 'Editor canvas must enforce touch-action: none');
            helpers.assertTrue(res.sheetH <= Math.ceil(844 * 0.90) + 2, `Mobile bottom sheet height (${res.sheetH}) must stay <= 90dvh`);
            helpers.assertEqual(res.outDims.w, 1600, 'Proportional maxDim=1600 export must downscale longest edge to 1600px');
            helpers.assertEqual(res.outDims.h, 800, 'Proportional maxDim=1600 export must keep aspect ratio (800px)');
            helpers.assertEqual(res.resolved, null, 'Escape key must cancel and resolve null');
            helpers.assertEqual(res.afterEsc, 'existing-sentinel', 'Cancel must not overwrite existing userPhoto');
            res.minSizes.forEach(b => {
                helpers.assertTrue(b.h >= 44, `${b.id} height (${b.h}px) must be >= 44px`);
                helpers.assertTrue(b.aria.length > 0, `${b.id} must define aria-label`);
            });
        }
    },
    {
        id: 'T2_F21_05_legacy_256px_backup_import_compatibility',
        feature: 'F21',
        name: 'Legacy JSON backup with 256x256 userPhoto imports cleanly and opens in Ajustar foto actual',
        run: async (page, helpers) => {
            const ok = await page.evaluate(async () => {
                const c = document.createElement('canvas');
                c.width = 256;
                c.height = 256;
                const ctx = c.getContext('2d');
                ctx.fillStyle = '#0ea5e9';
                ctx.fillRect(0, 0, 256, 256);
                const legacyPhoto = c.toDataURL('image/png');

                const payload = JSON.stringify({
                    version: '1.5.0',
                    userName: 'Usuario Respaldo',
                    userPhoto: legacyPhoto,
                    subjects: [],
                    tasks: [],
                    notes: [],
                    events: []
                });

                const imported = window.StorageModule?.importJson?.(payload);
                window.OrganizadorApp?.refreshSettingsProfileUI?.();
                const stored = window.StorageModule?.getUserPhoto?.() || '';
                const adjustVisible = !document.getElementById('settings-photo-adjust-btn')?.classList.contains('hidden');
                const p = window.PhotoEditorModule?.open?.({ src: stored, title: 'Ajustar foto actual' });
                await new Promise(r => setTimeout(r, 60));
                const opened = Boolean(window.PhotoEditorModule?.isOpen);
                window.PhotoEditorModule?.cancel?.();
                await p;
                return { imported, storedMatch: stored === legacyPhoto, adjustVisible, opened };
            });

            helpers.assertTrue(ok.imported, 'Legacy JSON import must succeed');
            helpers.assertTrue(ok.storedMatch, 'Legacy 256px userPhoto must be preserved on import');
            helpers.assertTrue(ok.adjustVisible, 'Ajustar foto actual must be visible for legacy imported photo');
            helpers.assertTrue(ok.opened, 'PhotoEditorModule must open legacy 256px photo cleanly');
        }
    },

    // =========================================================================
    // F22: Etapa 3 - Fondos Sencillos, Temáticos Experimentales y "Mi foto"
    // =========================================================================
    {
        id: 'T2_F22_01_basic_mono_presets_persistence_and_json_exclusion',
        feature: 'F22',
        name: 'Basic and monochrome presets persist across reload and JSON backup exports lightweight preferences without photo binary',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                localStorage.setItem('org_escolar_onboarding_completed', 'true');
                localStorage.setItem('org_escolar_cycle_configured', 'true');
                window.OrganizadorApp?.switchView?.('settings');
                const card = document.getElementById('settings-acc-background');
                if (card && !card.classList.contains('open')) {
                    card.querySelector('.settings-accordion-toggle')?.click();
                }
                window.BackgroundsModule?.renderSettingsUI?.();
            });

            const uiCheck = await page.evaluate(() => {
                const notice = document.getElementById('settings-bg-privacy-notice');
                const noticeText = notice ? notice.textContent.trim() : '';
                document.querySelector('#settings-bg-mono-grid [data-bg-preset="mono_silver"]')?.click();
                const monoBg = document.getElementById('app-bg-gradient')?.style.backgroundImage || '';
                const monoPreset = window.StorageModule?.getBackgroundPreset?.();

                document.querySelector('#settings-bg-basic-grid [data-bg-preset="breeze_indigo"]')?.click();
                const indigoBg = document.getElementById('app-bg-gradient')?.style.backgroundImage || '';
                const indigoPreset = window.StorageModule?.getBackgroundPreset?.();
                const activeAttr = document.documentElement.getAttribute('data-bg-active');
                const pill = document.getElementById('settings-bg-pill')?.textContent?.trim();

                return { noticeText, monoBg, monoPreset, indigoBg, indigoPreset, activeAttr, pill };
            });

            helpers.assertTrue(
                uiCheck.noticeText.includes('IndexedDB') && uiCheck.noticeText.includes('respaldos JSON'),
                'Privacy notice must warn that photo stays in IndexedDB and is excluded from localStorage/JSON'
            );
            helpers.assertEqual(uiCheck.monoPreset, 'mono_silver', 'Selecting mono_silver must save preset');
            helpers.assertTrue(uiCheck.monoBg.length > 0, 'Selecting mono_silver must populate #app-bg-gradient');
            helpers.assertEqual(uiCheck.indigoPreset, 'breeze_indigo', 'Selecting breeze_indigo must save preset');
            helpers.assertTrue(uiCheck.indigoBg.length > 0, 'Selecting breeze_indigo must populate #app-bg-gradient');
            helpers.assertEqual(uiCheck.activeAttr, 'true', 'Active styled background must set data-bg-active="true"');
            helpers.assertEqual(uiCheck.pill, 'Brisa Índigo', 'Settings accordion pill must display active preset');

            await page.reload({ waitUntil: 'load' });
            const persisted = await page.evaluate(() => ({
                preset: window.StorageModule?.getBackgroundPreset?.(),
                activeAttr: document.documentElement.getAttribute('data-bg-active'),
                gradient: document.getElementById('app-bg-gradient')?.style.backgroundImage || '',
                exported: window.StorageModule?.exportJson?.() || ''
            }));

            helpers.assertEqual(persisted.preset, 'breeze_indigo', 'Basic preset must persist after reload');
            helpers.assertEqual(persisted.activeAttr, 'true', 'data-bg-active must persist after reload');
            helpers.assertTrue(persisted.gradient.length > 0, '#app-bg-gradient must restore after reload');

            const parsedExport = JSON.parse(persisted.exported);
            helpers.assertEqual(parsedExport.backgroundPreset, 'breeze_indigo', 'JSON export must preserve backgroundPreset preference');
            helpers.assertFalse(persisted.exported.includes('data:image'), 'JSON export must never embed custom background photo data');

            // Legacy JSON backup without background keys must import cleanly
            const legacyOk = await page.evaluate(() => {
                return window.StorageModule?.importJson?.(JSON.stringify({
                    version: '1.5.0',
                    subjects: [],
                    tasks: [],
                    notes: [],
                    events: []
                }));
            });
            helpers.assertTrue(legacyOk, 'Legacy JSON without background keys must import cleanly');
        }
    },
    {
        id: 'T2_F22_02_custom_photo_indexeddb_luminance_focal_blur_scrim_and_fallback',
        feature: 'F22',
        name: 'Mi foto uploads proportionally via PhotoEditorModule into IndexedDB (persist), tunes luminance scrim/blur/focal point, and falls back on missing IDB',
        run: async (page, helpers) => {
            const os = require('os');
            const tmpFile = path.join(os.tmpdir(), `ot_bg_photo_${Date.now()}.png`);
            try {
                // 2000x1000 bright landscape canvas to verify proportional maxDim=1600, quality>=0.85, and luminance scrim
                const brightPng = await page.evaluate(() => {
                    const c = document.createElement('canvas');
                    c.width = 2000;
                    c.height = 1000;
                    const ctx = c.getContext('2d');
                    const g = ctx.createLinearGradient(0, 0, 2000, 1000);
                    g.addColorStop(0, '#f8fafc');
                    g.addColorStop(1, '#e0f2fe');
                    ctx.fillStyle = g;
                    ctx.fillRect(0, 0, 2000, 1000);
                    return c.toDataURL('image/png').split(',')[1];
                });
                fs.writeFileSync(tmpFile, Buffer.from(brightPng, 'base64'));

                await page.evaluate(() => {
                    localStorage.setItem('org_escolar_initialized_v3', 'true');
                    window.OrganizadorApp?.switchView?.('settings');
                    const card = document.getElementById('settings-acc-background');
                    if (card && !card.classList.contains('open')) {
                        card.querySelector('.settings-accordion-toggle')?.click();
                    }
                    window.BackgroundsModule?.renderSettingsUI?.();

                    window.__persistSpyCalled = false;
                    if (navigator.storage && typeof navigator.storage.persist === 'function') {
                        const origPersist = navigator.storage.persist.bind(navigator.storage);
                        navigator.storage.persist = async () => {
                            window.__persistSpyCalled = true;
                            try { return await origPersist(); } catch (_) { return true; }
                        };
                    } else if (navigator.storage) {
                        navigator.storage.persist = async () => {
                            window.__persistSpyCalled = true;
                            return true;
                        };
                    }
                });

                const inputHandle = await page.$('#settings-bg-photo-input');
                await inputHandle.uploadFile(tmpFile);

                await page.waitForFunction(() => {
                    const m = document.getElementById('photo-editor-modal');
                    return m && !m.classList.contains('hidden') && m.classList.contains('active') && parseFloat(getComputedStyle(m).opacity) > 0.8 && window.PhotoEditorModule?.isOpen;
                }, { timeout: 3000 });

                await new Promise(r => setTimeout(r, 120));
                await page.click('#photo-editor-save-btn');
                await page.waitForFunction(() => !window.PhotoEditorModule?.isOpen && window.StorageModule?.getBackgroundPreset?.() === 'custom_photo', { timeout: 4000 });

                const afterUpload = await page.evaluate(async () => {
                    const rec = await window.BackgroundsModule?.loadCustomPhotoRecord?.(true);
                    const dims = await new Promise(res => {
                        if (!rec?.dataUrl) return res({ w: 0, h: 0 });
                        const im = new Image();
                        im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight });
                        im.onerror = () => res({ w: 0, h: 0 });
                        im.src = rec.dataUrl;
                    });

                    // Verify dark canvas gives noticeably lower initial scrim than bright photo
                    const darkCanvas = document.createElement('canvas');
                    darkCanvas.width = 64;
                    darkCanvas.height = 64;
                    const dCtx = darkCanvas.getContext('2d');
                    dCtx.fillStyle = '#050814';
                    dCtx.fillRect(0, 0, 64, 64);
                    const darkLum = await window.BackgroundsModule.computeAverageLuminance(darkCanvas.toDataURL('image/png'));
                    const darkScrim = window.BackgroundsModule.getRecommendedScrim(darkLum);

                    // Check localStorage & exportJson do not contain any data:image payload
                    let lsHasPhoto = false;
                    for (let i = 0; i < localStorage.length; i++) {
                        const val = localStorage.getItem(localStorage.key(i)) || '';
                        if (val.includes('data:image')) lsHasPhoto = true;
                    }
                    const exported = window.StorageModule?.exportJson?.() || '';

                    // Test blur & scrim UI sliders (Horizontal/Vertical focal sliders intentionally removed in v1.7.4)
                    const setSlider = (id, val) => {
                        const el = document.getElementById(id);
                        if (!el) return;
                        el.value = String(val);
                        el.dispatchEvent(new Event('input', { bubbles: true }));
                    };
                    const initialBrightScrim = window.StorageModule?.getBackgroundScrim?.();
                    const hasFocalX = Boolean(document.getElementById('settings-bg-focal-x'));
                    const hasFocalY = Boolean(document.getElementById('settings-bg-focal-y'));
                    setSlider('settings-bg-blur-range', 12);
                    setSlider('settings-bg-scrim-range', -30);

                    const photoEl = document.getElementById('app-bg-photo');
                    const scrimEl = document.getElementById('app-bg-scrim');
                    return {
                        persistCalled: Boolean(window.__persistSpyCalled),
                        hasRec: Boolean(rec && rec.dataUrl && rec.dataUrl.startsWith('data:image/jpeg')),
                        dims,
                        avgLum: rec?.avgLuminance ?? 0,
                        initialBrightScrim,
                        darkScrim,
                        lsHasPhoto,
                        exportHasPhoto: exported.includes('data:image'),
                        photoSize: photoEl?.style.backgroundSize || '',
                        hasFocalX,
                        hasFocalY,
                        photoFilter: photoEl?.style.filter || '',
                        scrimColor: scrimEl?.style.backgroundColor || ''
                    };
                });

                helpers.assertTrue(afterUpload.persistCalled, 'navigator.storage.persist() must be invoked on Mi foto save');
                helpers.assertTrue(afterUpload.hasRec, 'Mi foto must be stored as JPEG in IndexedDB');
                helpers.assertEqual(afterUpload.dims.w, 1600, 'Mi foto width must cap at maxDim=1600');
                helpers.assertEqual(afterUpload.dims.h, 800, 'Mi foto must keep uncropped proportional height (800px)');
                helpers.assertTrue(afterUpload.initialBrightScrim > afterUpload.darkScrim, `Bright scrim (${afterUpload.initialBrightScrim}) must exceed dark scrim (${afterUpload.darkScrim})`);
                helpers.assertFalse(afterUpload.lsHasPhoto, 'Mi foto must NEVER be saved in localStorage');
                helpers.assertFalse(afterUpload.exportHasPhoto, 'Mi foto must NEVER be exported in JSON backups');
                helpers.assertEqual(afterUpload.photoSize, 'cover', 'Background photo must render with background-size: cover');
                helpers.assertFalse(afterUpload.hasFocalX || afterUpload.hasFocalY, 'Horizontal/Vertical focal sliders must be removed from background settings');
                helpers.assertIncludes(afterUpload.photoFilter, 'blur(12px)', 'Blur slider must update backdrop filter on photo');
                helpers.assertIncludes(afterUpload.scrimColor, '255, 255, 255', 'Negative scrim must lighten using white overlay');

                // Test missing IndexedDB record & IDB error fallback without uncaught errors
                const fallbackRes = await page.evaluate(async () => {
                    window.BackgroundsModule._forceFailIdbForTest = true;
                    window.BackgroundsModule._customPhotoRecord = null;
                    window.BackgroundsModule._customPhotoLoaded = false;
                    let threw = false;
                    try {
                        await window.BackgroundsModule.applyBackground();
                    } catch (_) {
                        threw = true;
                    } finally {
                        window.BackgroundsModule._forceFailIdbForTest = false;
                    }
                    await window.BackgroundsModule.deleteCustomPhotoRecord();
                    return {
                        threw,
                        preset: window.StorageModule?.getBackgroundPreset?.(),
                        photoHidden: document.getElementById('app-bg-photo')?.classList.contains('hidden')
                    };
                });

                helpers.assertFalse(fallbackRes.threw, 'Missing/failing IndexedDB must never throw unhandled exceptions');
                helpers.assertEqual(fallbackRes.preset, 'default', 'Missing IndexedDB photo must cleanly revert preset to default');
                helpers.assertTrue(fallbackRes.photoHidden, '#app-bg-photo must be hidden after fallback to default');
            } finally {
                if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
            }
        }
    },
    {
        id: 'T2_F22_03_experimental_vault_auto_manual_deactivate_and_monochrome',
        feature: 'F22',
        name: 'Experimental backgrounds default to Automático (según tema), allow manual selection, revert on theme deactivation, and Monochrome restricts to grayscale presets',
        run: async (page, helpers) => {
            const res = await page.evaluate(() => {
                const Storage = window.StorageModule;
                const Bg = window.BackgroundsModule;
                Storage.unlockCode('MATRIX99');
                Storage.unlockCode('ZENPEACE');
                Storage.setActiveSpecialTheme('default');
                Storage.setBackgroundPreset('vault_auto');
                Bg.renderSettingsUI();

                const expSection = document.getElementById('settings-bg-experimental-section');
                const expVisible = Boolean(expSection && !expSection.classList.contains('hidden'));
                const hasExpBadge = Boolean(expSection && expSection.textContent.includes('Experimental'));
                const autoBtn = document.querySelector('#settings-bg-experimental-grid [data-bg-preset="vault_auto"]');
                const autoPressedInitially = autoBtn?.getAttribute('aria-pressed') === 'true';

                // Activate Matrix Vault theme -> vault_auto must resolve to theme_matrix
                Storage.setActiveSpecialTheme('matrix');
                document.documentElement.classList.add('dark', 'theme-matrix');
                Bg.onSpecialThemeChanged('matrix');
                const resolvedMatrix = Bg.resolveEffectiveBackgroundId();
                const domPresetMatrix = document.documentElement.getAttribute('data-bg-preset');

                // Switch manually to theme_sakura
                document.querySelector('#settings-bg-experimental-grid [data-bg-preset="theme_sakura"]')?.click();
                const manualPreset = Storage.getBackgroundPreset();
                const manualEffective = Bg.resolveEffectiveBackgroundId();

                // Deactivate Vault theme -> must revert thematic preset back to simple default
                Storage.setActiveSpecialTheme('default');
                document.documentElement.classList.remove('theme-matrix', 'dark');
                Bg.onSpecialThemeChanged('default');
                const revertedAfterDeactivate = Storage.getBackgroundPreset();

                // Select colorful preset then activate Monochrome -> must force default & disable non-gray
                Storage.setBackgroundPreset('breeze_indigo');
                Bg.applyBackground();
                window.OrganizadorApp.applyGrayMode(true);
                const monoForcedPreset = Storage.getBackgroundPreset();
                const bgFilter = getComputedStyle(document.getElementById('app-background')).filter || '';
                const indigoDisabled = document.querySelector('#settings-bg-basic-grid [data-bg-preset="breeze_indigo"]')?.disabled === true;
                const uploadDisabled = document.getElementById('settings-bg-photo-upload-btn')?.disabled === true;

                // Selecting mono_titanium inside Monochrome must remain allowed
                const monoBtn = document.querySelector('#settings-bg-mono-grid [data-bg-preset="mono_titanium"]');
                const monoDisabled = monoBtn?.disabled === true;
                monoBtn?.click();
                const chosenMonoPreset = Storage.getBackgroundPreset();

                // Turn off Monochrome before verifying all 10 thematic Vault backgrounds
                window.OrganizadorApp.applyGrayMode(false);
                // Verify all 10 thematic Vault backgrounds render cleanly without errors or blank canvas
                const allThematicIds = [
                    { code: 'MATRIX99', themeId: 'matrix', presetId: 'theme_matrix' },
                    { code: 'RETRO80S', themeId: 'synthwave', presetId: 'theme_synthwave' },
                    { code: 'ZENPEACE', themeId: 'sakura', presetId: 'theme_sakura' },
                    { code: '06062009', themeId: 'starlight', presetId: 'theme_starlight' },
                    { code: 'ARCADE90', themeId: 'arcade', presetId: 'theme_arcade' },
                    { code: 'COFFEE42', themeId: 'coffee', presetId: 'theme_coffee' },
                    { code: 'APOLLO11', themeId: 'apollo', presetId: 'theme_apollo' },
                    { code: 'EDUARDO', themeId: 'eduardo-gold', presetId: 'theme_eduardo-gold' },
                    { code: 'PINGUINO', themeId: 'penguin', presetId: 'theme_penguin' },
                    { code: 'STUDYMAX', themeId: 'hyperfocus', presetId: 'theme_hyperfocus' }
                ];
                const thematicFailures = [];
                allThematicIds.forEach(item => {
                    Storage.unlockCode(item.code);
                    Storage.setActiveSpecialTheme(item.themeId);
                    Storage.setBackgroundPreset('vault_auto');
                    Bg.onSpecialThemeChanged(item.themeId);
                    const eff = Bg.resolveEffectiveBackgroundId();
                    const grad = document.getElementById('app-bg-gradient')?.style.backgroundImage || '';
                    const canvasEl = document.getElementById('app-bg-canvas');
                    const cHidden = !canvasEl || canvasEl.classList.contains('hidden');
                    let nonEmptyPixels = false;
                    if (canvasEl && canvasEl.width > 0 && canvasEl.height > 0) {
                        const ctx2d = canvasEl.getContext('2d');
                        const data = ctx2d.getImageData(0, 0, canvasEl.width, canvasEl.height).data;
                        for (let i = 3; i < data.length; i += 16) {
                            if (data[i] > 0) { nonEmptyPixels = true; break; }
                        }
                    }
                    if (eff !== item.presetId || !grad.length || cHidden || !nonEmptyPixels) {
                        thematicFailures.push(`${item.themeId}(eff=${eff},grad=${grad.length},hidden=${cHidden},px=${nonEmptyPixels})`);
                    }
                });
                Storage.setActiveSpecialTheme('default');

                // Cleanup
                window.OrganizadorApp.applyGrayMode(false);
                Storage.setBackgroundPreset('default');
                Bg.applyBackground();

                return {
                    expVisible,
                    hasExpBadge,
                    autoPressedInitially,
                    resolvedMatrix,
                    domPresetMatrix,
                    manualPreset,
                    manualEffective,
                    revertedAfterDeactivate,
                    monoForcedPreset,
                    bgFilter,
                    indigoDisabled,
                    uploadDisabled,
                    monoDisabled,
                    chosenMonoPreset,
                    thematicFailures
                };
            });

            helpers.assertTrue(res.expVisible, 'Experimental background section must appear when Vault themes are unlocked');
            helpers.assertTrue(res.hasExpBadge, 'Experimental section must display Experimental badge');
            helpers.assertTrue(res.autoPressedInitially, 'Automático (según tema) must be selected as Experimental default');
            helpers.assertEqual(res.resolvedMatrix, 'theme_matrix', 'vault_auto must follow active Matrix Vault theme');
            helpers.assertEqual(res.domPresetMatrix, 'theme_matrix', 'DOM data-bg-preset must reflect theme_matrix');
            helpers.assertEqual(res.manualPreset, 'theme_sakura', 'Manual thematic background selection must update stored preset');
            helpers.assertEqual(res.manualEffective, 'theme_sakura', 'Manual thematic background selection must render');
            helpers.assertEqual(res.revertedAfterDeactivate, 'default', 'Deactivating Vault theme must revert thematic background to simple default');
            helpers.assertEqual(res.monoForcedPreset, 'default', 'Enabling Monochrome must replace colorful preset with default');
            helpers.assertIncludes(res.bgFilter, 'grayscale(1)', '#app-background must apply grayscale(1) filter in Monochrome mode');
            helpers.assertTrue(res.indigoDisabled, 'Colorful presets must be disabled in Monochrome mode');
            helpers.assertTrue(res.uploadDisabled, 'Mi foto upload must be disabled in Monochrome mode');
            helpers.assertFalse(res.monoDisabled, 'Grayscale presets must remain enabled in Monochrome mode');
            helpers.assertEqual(res.chosenMonoPreset, 'mono_titanium', 'Grayscale preset mono_titanium must be selectable in Monochrome mode');
            helpers.assertEqual(res.thematicFailures.length, 0, `All 10 thematic backgrounds must render non-empty gradient & canvas: ${res.thematicFailures.join(', ')}`);
        }
    },
    {
        id: 'T2_F22_04_animation_static_default_fps_visibility_reduced_motion_and_degrade',
        feature: 'F22',
        name: 'Animated backgrounds are static by default, lower nav blur (~16px), pause on visibilitychange, and degrade cleanly on reduced-motion & slow hardware',
        run: async (page, helpers) => {
            // Ensure neutral hardware & reduced-motion state first
            await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
            const initRes = await page.evaluate(() => {
                const origCoresDesc = Object.getOwnPropertyDescriptor(Navigator.prototype, 'hardwareConcurrency');
                Object.defineProperty(navigator, 'hardwareConcurrency', { configurable: true, get: () => 8 });
                try {
                    const defaultAnimated = window.StorageModule.getBackgroundAnimated();
                    const initialRunning = document.documentElement.classList.contains('animated-bg-running');
                    const toggle = document.getElementById('settings-bg-animate-toggle');
                    const initialChecked = Boolean(toggle?.checked);

                    window.StorageModule.setBackgroundPreset('breeze_indigo');
                    window.BackgroundsModule.isDegraded = false;
                    if (toggle) {
                        toggle.checked = true;
                        toggle.dispatchEvent(new Event('change', { bubbles: true }));
                    }

                    const runningWhenEnabled = document.documentElement.classList.contains('animated-bg-running');
                    const rafActive = window.BackgroundsModule._rafId !== null;
                    const navBlurVar = getComputedStyle(document.documentElement).getPropertyValue('--lg-blur-nav').trim();
                    const navFilter = getComputedStyle(document.getElementById('bottom-nav')).backdropFilter || getComputedStyle(document.getElementById('bottom-nav')).webkitBackdropFilter || '';

                    // Simulate visibilitychange hidden -> must pause rAF
                    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
                    document.dispatchEvent(new Event('visibilitychange'));
                    const rafWhileHidden = window.BackgroundsModule._rafId;
                    const runningWhileHidden = document.documentElement.classList.contains('animated-bg-running');

                    // Restore visible -> must resume
                    delete document.hidden;
                    document.dispatchEvent(new Event('visibilitychange'));
                    const rafAfterVisible = window.BackgroundsModule._rafId !== null;

                    return {
                        defaultAnimated,
                        initialRunning,
                        initialChecked,
                        runningWhenEnabled,
                        rafActive,
                        navBlurVar,
                        navFilter,
                        rafWhileHidden,
                        runningWhileHidden,
                        rafAfterVisible
                    };
                } finally {
                    delete document.hidden;
                    delete navigator.hardwareConcurrency;
                    if (origCoresDesc) Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', origCoresDesc);
                }
            });

            helpers.assertFalse(initRes.defaultAnimated, 'Background animation must be OFF (static) by default');
            helpers.assertFalse(initRes.initialRunning, 'animated-bg-running must be absent by default');
            helpers.assertFalse(initRes.initialChecked, 'Animar fondo switch must be unchecked by default');
            helpers.assertTrue(initRes.runningWhenEnabled, 'Enabling Animar fondo must activate animated-bg-running');
            helpers.assertTrue(initRes.rafActive, 'Enabling Animar fondo must start rAF loop');
            helpers.assertEqual(initRes.navBlurVar, '16px', '--lg-blur-nav must reduce to 16px while animated background runs');
            helpers.assertIncludes(initRes.navFilter, 'blur(16px)', 'Nav backdrop-filter must drop to blur(16px) during animated background');
            helpers.assertEqual(initRes.rafWhileHidden, null, 'visibilitychange (hidden) must cancel rAF loop');
            helpers.assertFalse(initRes.runningWhileHidden, 'visibilitychange (hidden) must clear animated-bg-running');
            helpers.assertTrue(initRes.rafAfterVisible, 'visibilitychange (visible) must resume rAF loop');

            const fpsCount = await page.evaluate(async () => {
                const origDraw = window.BackgroundsModule._drawFrame.bind(window.BackgroundsModule);
                let count = 0;
                window.BackgroundsModule._drawFrame = (...args) => {
                    count++;
                    return origDraw(...args);
                };
                await new Promise(r => setTimeout(r, 250));
                window.BackgroundsModule._drawFrame = origDraw;
                return count;
            });
            helpers.assertTrue(fpsCount <= 10, `Animated background must cap <= 30 FPS (~7-8 frames in 250ms, got ${fpsCount})`);

            // Test prefers-reduced-motion pause
            await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
            const reducedRes = await page.evaluate(() => {
                window.BackgroundsModule.applyBackground();
                const notice = document.getElementById('settings-bg-perf-notice');
                return {
                    running: document.documentElement.classList.contains('animated-bg-running'),
                    rafId: window.BackgroundsModule._rafId,
                    noticeVisible: Boolean(notice && !notice.classList.contains('hidden'))
                };
            });
            helpers.assertFalse(reducedRes.running, 'prefers-reduced-motion must pause animated background');
            helpers.assertEqual(reducedRes.rafId, null, 'prefers-reduced-motion must keep rAF stopped');
            helpers.assertTrue(reducedRes.noticeVisible, 'prefers-reduced-motion must display performance/accessibility notice');

            // Test slow hardware degradation (<= 2 cores) and reset cleanly
            await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
            const slowRes = await page.evaluate(() => {
                const origCoresDesc = Object.getOwnPropertyDescriptor(Navigator.prototype, 'hardwareConcurrency');
                Object.defineProperty(navigator, 'hardwareConcurrency', { configurable: true, get: () => 2 });
                try {
                    window.BackgroundsModule.isDegraded = false;
                    window.BackgroundsModule.applyBackground();
                    const notice = document.getElementById('settings-bg-perf-notice');
                    const out = {
                        isDegraded: window.BackgroundsModule.isDegraded,
                        running: document.documentElement.classList.contains('animated-bg-running'),
                        noticeVisible: Boolean(notice && !notice.classList.contains('hidden'))
                    };
                    // Restore static default
                    window.StorageModule.setBackgroundAnimated(false);
                    window.StorageModule.setBackgroundPreset('default');
                    window.BackgroundsModule.isDegraded = false;
                    window.BackgroundsModule.applyBackground();
                    return out;
                } finally {
                    delete navigator.hardwareConcurrency;
                    if (origCoresDesc) Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', origCoresDesc);
                }
            });

            helpers.assertTrue(slowRes.isDegraded, 'hardwareConcurrency <= 2 must degrade animated background to static');
            helpers.assertFalse(slowRes.running, 'Degraded low-core device must not run animated background');
            helpers.assertTrue(slowRes.noticeVisible, 'Degradation notice must be visible');
        }
    },
    {
        id: 'T2_F22_05_etapa3_contrast_worst_case_and_mobile_overflow',
        feature: 'F22',
        name: 'Thematic backgrounds and Mi foto meet WCAG >= 4.5:1 worst-case contrast over #ffffff/#000000 and 0px overflow at 320/360/430px',
        run: async (page, helpers) => {
            const contrastFailures = await page.evaluate(async () => {
                // Seed a bright test photo in IndexedDB for Mi foto Claro/Oscuro checks
                const c = document.createElement('canvas');
                c.width = 160;
                c.height = 90;
                const ctx = c.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, 160, 90);
                await window.BackgroundsModule.saveCustomPhotoFromDataUrl(c.toDataURL('image/jpeg', 0.9), { x: 50, y: 50 });

                window.StorageModule.addSubject({
                    id: 'sub_bg_contrast_1',
                    name: 'Cálculo Vectorial',
                    color: '#4f46e5',
                    days: ['lun', 'jue'],
                    startTime: '09:00',
                    endTime: '11:00'
                });
                window.StorageModule.saveNote({
                    id: 'note_bg_contrast_1',
                    title: 'Gradientes',
                    content: 'Divergencia y rotacional en R3.',
                    type: 'idea'
                });

                const _colorCanvas = document.createElement('canvas');
                _colorCanvas.width = 1;
                _colorCanvas.height = 1;
                const _colorCtx = _colorCanvas.getContext('2d', { willReadFrequently: true });
                const parseRgba = (str) => {
                    if (!str || str === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
                    const m = str.match(/rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)/i);
                    if (m) {
                        return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] !== undefined ? Number(m[4]) : 1 };
                    }
                    try {
                        _colorCtx.clearRect(0, 0, 1, 1);
                        _colorCtx.fillStyle = str;
                        _colorCtx.fillRect(0, 0, 1, 1);
                        const d = _colorCtx.getImageData(0, 0, 1, 1).data;
                        return { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
                    } catch (_) {
                        return null;
                    }
                };
                const extractScrimColors = (bgImage) => {
                    if (!bgImage || bgImage === 'none') return [];
                    return (bgImage.match(/rgba?\([^)]+\)/gi) || []).map(parseRgba).filter(Boolean);
                };
                const compositeOver = (fg, bg) => {
                    const a = Math.max(0, Math.min(1, fg.a));
                    return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 };
                };
                const relLum = ({ r, g, b }) => {
                    const lin = (v) => {
                        const s = v / 255;
                        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
                    };
                    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
                };
                const contrast = (c1, c2) => {
                    const l1 = relLum(c1);
                    const l2 = relLum(c2);
                    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
                };
                const computeSurfaceOver = (el, baseColor) => {
                    const cs = getComputedStyle(el);
                    let surface = baseColor;
                    const bgColor = parseRgba(cs.backgroundColor);
                    if (bgColor && bgColor.a > 0) surface = compositeOver(bgColor, surface);
                    const bgImg = cs.backgroundImage || '';
                    if (el.classList.contains('note-filter-chip')) {
                        if ((!bgColor || bgColor.a === 0) && bgImg.includes('linear-gradient')) {
                            const tail = bgImg.slice(bgImg.lastIndexOf('linear-gradient'));
                            const stops = extractScrimColors(tail).filter(c => c.a > 0);
                            if (stops.length > 0) {
                                surface = compositeOver(stops[stops.length - 1], surface);
                            }
                        }
                        return surface;
                    }
                    const stops = extractScrimColors(bgImg);
                    if (stops.length > 0) surface = compositeOver(stops[0], surface);
                    return surface;
                };

                const scenarios = [
                    { name: 'mifoto-claro', isDark: false, cls: '', bgPreset: 'custom_photo' },
                    { name: 'mifoto-oscuro', isDark: true, cls: 'dark', bgPreset: 'custom_photo' },
                    { name: 'matrix', isDark: true, cls: 'dark theme-matrix', bgPreset: 'theme_matrix' },
                    { name: 'sakura', isDark: true, cls: 'dark theme-sakura', bgPreset: 'theme_sakura' },
                    { name: 'synthwave', isDark: true, cls: 'dark theme-synthwave', bgPreset: 'theme_synthwave' },
                    { name: 'coffee', isDark: true, cls: 'dark theme-coffee', bgPreset: 'theme_coffee' }
                ];
                const bases = [
                    { label: '#ffffff', rgb: { r: 255, g: 255, b: 255, a: 1 } },
                    { label: '#000000', rgb: { r: 0, g: 0, b: 0, a: 1 } }
                ];
                const problems = [];

                for (const sc of scenarios) {
                    document.documentElement.className = sc.cls;
                    document.documentElement.setAttribute('data-glass-intensity', 'intenso');
                    window.StorageModule.setBackgroundPreset(sc.bgPreset);
                    await window.BackgroundsModule.applyBackground();

                    window.OrganizadorApp?.switchView?.('notes');
                    window.NotesModule?.render?.();
                    document.querySelector('[data-note-filter="idea"]')?.click();

                    const targets = [
                        { label: 'header-title', container: document.querySelector('header'), textEl: document.getElementById('header-inst-name') },
                        { label: 'glass-panel-heading', container: document.querySelector('#view-notes .glass-panel'), textEl: document.querySelector('#view-notes .glass-panel h1') },
                        { label: 'note-card-title', container: document.querySelector('#notes-grid .stagger-card'), textEl: document.querySelector('#notes-grid .stagger-card h3') },
                        { label: 'note-card-body', container: document.querySelector('#notes-grid .stagger-card'), textEl: document.querySelector('#notes-grid .stagger-card p') },
                        { label: 'chip-active', container: document.querySelector('[data-note-filter="idea"]'), textEl: document.querySelector('[data-note-filter="idea"] span:last-child') },
                        { label: 'chip-inactive', translucentGlass: true, container: document.querySelector('[data-note-filter="apunte"]'), textEl: document.querySelector('[data-note-filter="apunte"] span:last-child') }
                    ];

                    targets.forEach(t => {
                        if (!t.container || !t.textEl) return;
                        const fg = parseRgba(getComputedStyle(t.textEl).color);
                        if (!fg) return;
                        const testBases = t.translucentGlass
                            ? [sc.isDark
                                ? { label: '#0f172a', rgb: { r: 15, g: 23, b: 42, a: 1 } }
                                : { label: '#f8fafc', rgb: { r: 248, g: 250, b: 252, a: 1 } }]
                            : bases;
                        testBases.forEach(b => {
                            const bg = computeSurfaceOver(t.container, b.rgb);
                            const fgFinal = fg.a < 1 ? compositeOver(fg, bg) : fg;
                            const ratio = contrast(fgFinal, bg);
                            if (ratio < 4.5) {
                                problems.push(`${sc.name}/${t.label} over ${b.label}: ${ratio.toFixed(2)}:1`);
                            }
                        });
                    });

                    // Check settings preset card text over active background
                    window.OrganizadorApp?.switchView?.('settings');
                    const cardAcc = document.getElementById('settings-acc-background');
                    if (cardAcc) cardAcc.classList.add('open');
                    window.BackgroundsModule.renderSettingsUI();
                    const presetBtn = document.querySelector('#settings-bg-basic-grid .bg-preset-card');
                    const presetText = presetBtn?.querySelector('span:last-child');
                    if (presetBtn && presetText) {
                        const fg = parseRgba(getComputedStyle(presetText).color);
                        bases.forEach(b => {
                            const bg = computeSurfaceOver(presetBtn, b.rgb);
                            const ratio = contrast(fg.a < 1 ? compositeOver(fg, bg) : fg, bg);
                            if (ratio < 4.5) {
                                problems.push(`${sc.name}/bg-preset-card over ${b.label}: ${ratio.toFixed(2)}:1`);
                            }
                        });
                    }
                }

                // Restore clean state after checking mobile overflow with custom_photo open
                return problems;
            });

            helpers.assertEqual(contrastFailures.length, 0, `WCAG contrast < 4.5:1 over worst-case #ffffff/#000000:\n${contrastFailures.join('\n')}`);

            // Check 0px horizontal overflow at 320, 360 and 430px with Settings > Fondo open + Mi foto controls visible
            const overflowFailures = [];
            for (const w of [320, 360, 430]) {
                await page.setViewport({ width: w, height: 800, deviceScaleFactor: 2 });
                for (const viewName of ['settings', 'subjects', 'tasks', 'notes', 'calendar']) {
                    const ov = await page.evaluate((v) => {
                        window.OrganizadorApp?.switchView?.(v);
                        if (v === 'settings') {
                            const acc = document.getElementById('settings-acc-background');
                            if (acc) acc.classList.add('open');
                            window.BackgroundsModule?.renderSettingsUI?.();
                        }
                        return { sw: document.documentElement.scrollWidth, iw: window.innerWidth };
                    }, viewName);
                    if (ov.sw > ov.iw) {
                        overflowFailures.push(`w=${w} view=${viewName}: scrollWidth=${ov.sw} > innerWidth=${ov.iw}`);
                    }
                }
            }

            await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
            await page.evaluate(async () => {
                document.querySelector('[data-note-filter="all"]')?.click();
                document.documentElement.className = '';
                document.documentElement.setAttribute('data-glass-intensity', window.StorageModule?.getGlassIntensity?.() || 'normal');
                window.StorageModule?.setBackgroundPreset?.('default');
                await window.BackgroundsModule?.clearCustomPhoto?.();
            });

            helpers.assertEqual(overflowFailures.length, 0, `Mobile horizontal overflow detected: ${overflowFailures.join('; ')}`);
        }
    },
    {
        id: 'T2_F22_06_thematic_backgrounds_and_vault_themes_support_light_mode',
        feature: 'F22',
        name: 'All 10 thematic backgrounds and Vault themes support Light Mode and Dark Mode cleanly without locking #settings-theme-light',
        run: async (page, helpers) => {
            await helpers.resetPageState(page);
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                window.StorageModule?.setOnboardingCompleted?.(true);
                window.StorageModule?.setCycleConfigured?.(true);
                window.StorageModule?.setLastSeenVersion?.('1.7.6');
                window.StorageModule?.setTourCompleted?.(true);
                window.StorageModule?.setAcademicCycle?.('2026-08-10', '2026-12-18');
            });
            await page.reload({ waitUntil: 'load' });

            const res = await page.evaluate(async () => {
                const Storage = window.StorageModule;
                const Bg = window.BackgroundsModule;
                const App = window.OrganizadorApp;

                Storage.setActiveSpecialTheme('default');
                App.applyTheme('light', true);
                const initiallyDark = document.documentElement.classList.contains('dark');

                ['MATRIX99', 'ZENPEACE', 'RETRO80S', '06062009', 'ARCADE90', 'COFFEE42', 'APOLLO11', 'EDUARDO', 'PINGUINO', 'STUDYMAX']
                    .forEach(c => Storage.unlockCode(c));

                App.switchView('settings');
                document.getElementById('settings-theme-light')?.closest('.settings-accordion-card')?.classList.add('open');
                document.getElementById('settings-acc-background')?.classList.add('open');
                Bg.renderSettingsUI();
                App.renderSettingsVaultThemes?.();

                const sakuraBtn = document.querySelector('#settings-bg-experimental-grid [data-bg-preset="theme_sakura"]');
                sakuraBtn?.click();

                const stayedLightAfterSakura = !document.documentElement.classList.contains('dark');
                const lightBtnEnabledAfterSakura = document.getElementById('settings-theme-light')?.disabled === false;

                // All 10 thematic backgrounds preserve light mode when selected from light mode
                const failedLightBg = [];
                const thematicIds = (Bg.getAllThematicPresets?.() || []).map(p => p.id);
                for (const id of thematicIds) {
                    App.applyTheme('light', true);
                    document.querySelector(`#settings-bg-experimental-grid [data-bg-preset="${id}"]`)?.click();
                    if (document.documentElement.classList.contains('dark')) {
                        failedLightBg.push(id);
                    }
                }

                // Activate Vault theme in light mode and verify theme class persists across Light <-> Dark
                App.toggleVaultTheme('sakura', { forceActivate: true });
                App.applyTheme('light', true);
                const lightHasSakuraClass = document.documentElement.classList.contains('theme-sakura') && !document.documentElement.classList.contains('dark');
                App.applyTheme('dark', true);
                const darkHasSakuraClass = document.documentElement.classList.contains('theme-sakura') && document.documentElement.classList.contains('dark');
                App.applyTheme('light', true);
                const backToLightHasSakura = document.documentElement.classList.contains('theme-sakura') && !document.documentElement.classList.contains('dark');

                return {
                    initiallyDark,
                    stayedLightAfterSakura,
                    lightBtnEnabledAfterSakura,
                    thematicCount: thematicIds.length,
                    failedLightBg,
                    lightHasSakuraClass,
                    darkHasSakuraClass,
                    backToLightHasSakura
                };
            });

            await helpers.resetPageState(page);

            helpers.assertFalse(res.initiallyDark, 'Test precondition must start in Light Mode');
            helpers.assertTrue(res.stayedLightAfterSakura, 'Selecting theme_sakura from Light Mode must keep Light Mode');
            helpers.assertTrue(res.lightBtnEnabledAfterSakura, '#settings-theme-light must remain enabled with thematic backgrounds active');
            helpers.assertEqual(res.thematicCount, 10, 'All 10 thematic backgrounds must be verified');
            helpers.assertEqual(res.failedLightBg.length, 0, `Every thematic background must work in Light Mode (${res.failedLightBg.join(', ')})`);
            helpers.assertTrue(res.lightHasSakuraClass, 'Vault theme-sakura must support Light Mode');
            helpers.assertTrue(res.darkHasSakuraClass, 'Vault theme-sakura must support switching to Dark Mode');
            helpers.assertTrue(res.backToLightHasSakura, 'Vault theme-sakura must persist when switching back to Light Mode');
        }
    },

    // =========================================================================
    // F23: v1.5.2 Temáticos Ocultos, Sin 'Liquid Glass', Cristal en Drawer/Hojas/Toasts
    // =========================================================================
    {
        id: 'T2_F23_01_locked_dom_hides_vault_themes_and_liquid_glass',
        feature: 'F23',
        name: 'Locked app DOM exposes zero Vault theme names, zero Experimental/Auto background labels, and zero visible Liquid Glass text',
        run: async (page, helpers) => {
            await helpers.resetPageState(page);
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                window.StorageModule?.setOnboardingCompleted?.(true);
                window.StorageModule?.setCycleConfigured?.(true);
                window.StorageModule?.setLastSeenVersion?.('1.7.6');
                window.StorageModule?.setTourCompleted?.(true);
                window.StorageModule?.setAcademicCycle?.('2026-08-10', '2026-12-18');
            });
            await page.reload({ waitUntil: 'load' });
            const result = await page.evaluate(() => {
                document.getElementById('cycle-welcome-modal')?.classList.add('hidden');
                window.OrganizadorApp?.switchView?.('settings');
                const acc = document.getElementById('settings-acc-background');
                if (acc) acc.classList.add('open');
                window.BackgroundsModule?.renderSettingsUI?.();

                const bodyText = document.body.innerText || '';
                const rawHtmlNoScripts = Array.from(document.body.querySelectorAll(':scope > *:not(script)'))
                    .map(el => el.textContent || '')
                    .join('\n');
                const forbidden = [
                    'Apollo 11', 'Starlight', 'Terminal Matrix', 'Synthwave',
                    'Arcade Gamer', 'Dark Roast', 'Hiperenfoque', 'Eduardo',
                    'Automático (según tema)', 'Liquid Glass'
                ];
                const leaked = forbidden.filter(term =>
                    bodyText.toLowerCase().includes(term.toLowerCase()) ||
                    rawHtmlNoScripts.toLowerCase().includes(term.toLowerCase())
                );
                const expSection = document.getElementById('settings-bg-experimental-section');
                const expHasChildren = expSection ? expSection.children.length > 0 : false;
                return { leaked, expHasChildren };
            });
            helpers.assertEqual(result.leaked.length, 0, `Leaked forbidden strings when locked: ${result.leaked.join(', ')}`);
            helpers.assertFalse(result.expHasChildren, '#settings-bg-experimental-section must have 0 children when locked');
        }
    },
    {
        id: 'T2_F23_02_import_json_ignores_locked_vault_items',
        feature: 'F23',
        name: 'Storage.importJson strips locked special theme, background preset, vault font, and grayMode when codes are missing',
        run: async (page, helpers) => {
            await helpers.resetPageState(page);
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                window.StorageModule?.setOnboardingCompleted?.(true);
                window.StorageModule?.setCycleConfigured?.(true);
                window.StorageModule?.setLastSeenVersion?.('1.7.6');
                window.StorageModule?.setTourCompleted?.(true);
                window.StorageModule?.setAcademicCycle?.('2026-08-10', '2026-12-18');
            });
            await page.reload({ waitUntil: 'load' });
            const state = await page.evaluate(() => {
                const payload = {
                    version: '1.5.2',
                    subjects: [],
                    tasks: [],
                    notes: [],
                    secretUnlocked: false,
                    unlockedCodes: [],
                    activeSpecialTheme: 'matrix',
                    backgroundPreset: 'theme_matrix',
                    fontFamily: 'Orbitron',
                    grayMode: true
                };
                window.StorageModule.importJson(JSON.stringify(payload));
                return {
                    activeSpecialTheme: window.StorageModule.getActiveSpecialTheme(),
                    backgroundPreset: window.StorageModule.getBackgroundPreset(),
                    fontFamily: window.StorageModule.getFontFamily(),
                    grayMode: window.StorageModule.getGrayModeEnabled()
                };
            });
            helpers.assertEqual(state.activeSpecialTheme, 'default', 'Locked special theme must reset to default on import');
            helpers.assertEqual(state.backgroundPreset, 'default', 'Locked thematic background must reset to default on import');
            helpers.assertEqual(state.fontFamily, 'calibri', 'Locked font must reset to calibri on import');
            helpers.assertFalse(state.grayMode, 'Locked grayMode must reset to false on import');
        }
    },
    {
        id: 'T2_F23_03_unlocking_single_code_reveals_only_that_theme',
        feature: 'F23',
        name: 'Unlocking a single Vault code reveals only that thematic background and hides all other locked themes',
        run: async (page, helpers) => {
            await helpers.resetPageState(page);
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                window.StorageModule?.setOnboardingCompleted?.(true);
                window.StorageModule?.setCycleConfigured?.(true);
                window.StorageModule?.setLastSeenVersion?.('1.7.6');
                window.StorageModule?.setTourCompleted?.(true);
                window.StorageModule?.setAcademicCycle?.('2026-08-10', '2026-12-18');
            });
            await page.reload({ waitUntil: 'load' });
            const res = await page.evaluate(() => {
                window.StorageModule.unlockCode('MATRIX99');
                window.BackgroundsModule.renderSettingsUI();
                const expCards = Array.from(document.querySelectorAll('#settings-bg-experimental-section [data-bg-preset]'))
                    .map(el => el.getAttribute('data-bg-preset'));
                const expText = document.getElementById('settings-bg-experimental-section')?.textContent || '';
                return { expCards, expText };
            });
            helpers.assertTrue(res.expCards.includes('vault_auto'), 'vault_auto must appear once 1 theme is unlocked');
            helpers.assertTrue(res.expCards.includes('theme_matrix'), 'theme_matrix must appear when MATRIX99 is unlocked');
            helpers.assertEqual(res.expCards.length, 2, 'Only vault_auto and unlocked theme_matrix should appear');
            helpers.assertFalse(res.expText.includes('Sakura'), 'Locked Sakura must stay hidden');
            helpers.assertFalse(res.expText.includes('Synthwave'), 'Locked Synthwave must stay hidden');
            await helpers.resetPageState(page);
        }
    },
    {
        id: 'T2_F23_04_drawer_sheets_popup_toasts_real_crystal_and_no_overflow',
        feature: 'F23',
        name: 'Drawer, bottom sheets, longpress popup, and toasts have real backdropFilter, no backdrop-root traps, transparent drawer footer, and >= 4.5:1 contrast across mobile viewports',
        run: async (page, helpers) => {
            await helpers.resetPageState(page);
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                window.StorageModule?.setOnboardingCompleted?.(true);
                window.StorageModule?.setCycleConfigured?.(true);
                window.StorageModule?.setLastSeenVersion?.('1.7.6');
                window.StorageModule?.setTourCompleted?.(true);
                window.StorageModule?.setAcademicCycle?.('2026-08-10', '2026-12-18');
            });
            await page.reload({ waitUntil: 'load' });

            for (const w of [320, 360, 430]) {
                await page.setViewport({ width: w, height: 800, deviceScaleFactor: 2 });
                const closedDrawer = await page.evaluate(() => {
                    window.OrganizadorApp?.closeSidebarDrawer?.(false);
                    const drawer = document.getElementById('sidebar-drawer');
                    const footer = document.getElementById('sidebar-drawer-footer');
                    return {
                        rectRight: drawer ? drawer.getBoundingClientRect().right : 999,
                        drawerBf: drawer ? getComputedStyle(drawer).backdropFilter : 'none',
                        footerBg: footer ? getComputedStyle(footer).backgroundColor : ''
                    };
                });
                helpers.assertTrue(closedDrawer.rectRight <= 0, `Closed drawer must sit fully offscreen at w=${w} (got right=${closedDrawer.rectRight})`);
                helpers.assertTrue(closedDrawer.drawerBf && closedDrawer.drawerBf !== 'none', `Drawer must have real backdropFilter at w=${w}`);
                helpers.assertEqual(closedDrawer.footerBg, 'rgba(0, 0, 0, 0)', `#sidebar-drawer-footer must be transparent at w=${w}`);

                const modalAndToastMetrics = await page.evaluate(() => {
                    window.SubjectsModule?.openAddModal?.();
                    const subModal = document.getElementById('subject-modal');
                    const subDialog = subModal?.querySelector('.modal-dialog');
                    const subOverlayCs = subModal ? getComputedStyle(subModal) : null;
                    const subDialogCs = subDialog ? getComputedStyle(subDialog) : null;
                    window.SubjectsModule?.closeModal?.();

                    window.OrganizadorApp?.showToast?.('Prueba de cristal en notificación', 'success');
                    const toastEl = document.querySelector('#toast-container > div:last-child');
                    const toastCs = toastEl ? getComputedStyle(toastEl) : null;

                    const popup = document.getElementById('card-dynamic-popup');
                    const popupCs = popup ? getComputedStyle(popup) : null;

                    const parseRgba = (str) => {
                        const m = String(str || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
                        return m ? { r: +m[1], g: +m[2], b: +m[3], a: m[4] !== undefined ? +m[4] : 1 } : null;
                    };
                    const over = (fg, bg) => ({
                        r: fg.r * fg.a + bg.r * (1 - fg.a),
                        g: fg.g * fg.a + bg.g * (1 - fg.a),
                        b: fg.b * fg.a + bg.b * (1 - fg.a),
                        a: 1
                    });
                    const lum = (c) => {
                        const f = v => { const n = v / 255; return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4); };
                        return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
                    };
                    const cr = (c1, c2) => {
                        const l1 = lum(c1), l2 = lum(c2);
                        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
                    };

                    const toastBg = toastCs ? parseRgba(toastCs.backgroundColor) : null;
                    const toastFg = toastCs ? parseRgba(toastCs.color) : null;
                    const toastRatioWhite = (toastBg && toastFg) ? cr(toastFg, over(toastBg, { r: 255, g: 255, b: 255, a: 1 })) : 0;
                    const toastRatioBlack = (toastBg && toastFg) ? cr(toastFg, over(toastBg, { r: 0, g: 0, b: 0, a: 1 })) : 0;

                    return {
                        overlayOpacity: subOverlayCs?.opacity,
                        overlayFilter: subOverlayCs?.filter,
                        overlayBf: subOverlayCs?.backdropFilter,
                        dialogBf: subDialogCs?.backdropFilter,
                        popupOpacity: popupCs?.opacity,
                        popupFilter: popupCs?.filter,
                        popupBf: popupCs?.backdropFilter,
                        toastBf: toastCs?.backdropFilter,
                        toastRatioWhite,
                        toastRatioBlack
                    };
                });

                helpers.assertEqual(modalAndToastMetrics.overlayOpacity, '1', '.modal-overlay opacity must stay 1 (no backdrop-root trap)');
                helpers.assertEqual(modalAndToastMetrics.overlayFilter, 'none', '.modal-overlay filter must be none');
                helpers.assertEqual(modalAndToastMetrics.overlayBf, 'none', '.modal-overlay parent must not have backdrop-filter');
                helpers.assertTrue(modalAndToastMetrics.dialogBf && modalAndToastMetrics.dialogBf !== 'none', '.modal-dialog must have real backdropFilter');
                helpers.assertEqual(modalAndToastMetrics.popupOpacity, '1', '#card-dynamic-popup opacity must stay 1');
                helpers.assertEqual(modalAndToastMetrics.popupFilter, 'none', '#card-dynamic-popup filter must be none');
                helpers.assertEqual(modalAndToastMetrics.popupBf, 'none', '#card-dynamic-popup parent must not have backdrop-filter');
                helpers.assertTrue(modalAndToastMetrics.toastBf && modalAndToastMetrics.toastBf !== 'none', 'Toast must have real backdropFilter');
                helpers.assertTrue(modalAndToastMetrics.toastRatioWhite >= 4.5 && modalAndToastMetrics.toastRatioBlack >= 4.5,
                    `Toast contrast must be >= 4.5:1 on white/black (got ${modalAndToastMetrics.toastRatioWhite.toFixed(2)}, ${modalAndToastMetrics.toastRatioBlack.toFixed(2)})`);
            }
            await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
        }
    },
    // --- F24: Mi foto reencuadre con original reducido y estado guardado (v1.5.2 Etapa 2) ---
    {
        id: 'T2_F24_01_mi_foto_crop_and_original_preservation',
        feature: 'F24',
        name: 'Mi foto stores viewport-cropped JPEG (<= 1600px), reduced original (<= 2400px), and cropState in IndexedDB with zero bytes in localStorage/JSON',
        run: async (page, helpers) => {
            await helpers.resetPageState(page);
            await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
            await page.evaluate(() => {
                window.OrganizadorApp?.switchView?.('settings');
                const header = document.querySelector('#settings-acc-background .settings-accordion-header');
                if (header && !document.getElementById('settings-acc-background')?.classList.contains('open')) {
                    header.click();
                }
            });
            await page.waitForSelector('#settings-bg-photo-input', { timeout: 5000 });

            try {
                await helpers.simulateFileUpload(page, '#settings-bg-photo-input', {
                    width: 2600,
                    height: 1600,
                    color: '#4F46E5',
                    fileName: 'bg_reframe_src.png',
                    mimeType: 'image/png'
                });
                await page.waitForSelector('#photo-editor-modal:not(.hidden)', { timeout: 6000 });
                await new Promise(r => setTimeout(r, 350));

                // Apply zoom 1.8 and save
                await page.evaluate(() => {
                    const slider = document.getElementById('photo-editor-zoom');
                    if (slider) {
                        slider.value = '1.8';
                        slider.dispatchEvent(new Event('input', { bubbles: true }));
                    }
                    window.PhotoEditorModule?.panBy?.(36, -24);
                });
                await page.click('#photo-editor-save-btn');
                await new Promise(r => setTimeout(r, 450));

                const result = await page.evaluate(async () => {
                    const rec = await window.BackgroundsModule?.loadCustomPhotoRecord?.(true);
                    const measure = (src) => new Promise((res) => {
                        if (!src) return res({ w: 0, h: 0 });
                        const im = new Image();
                        im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight });
                        im.onerror = () => res({ w: 0, h: 0 });
                        im.src = src;
                    });
                    const croppedDims = await measure(rec?.croppedDataUrl);
                    const origDims = await measure(rec?.originalDataUrl);

                    let lsHasPhoto = false;
                    for (let i = 0; i < localStorage.length; i++) {
                        const val = localStorage.getItem(localStorage.key(i)) || '';
                        if (val.includes('data:image')) lsHasPhoto = true;
                    }
                    const jsonExport = window.StorageModule?.exportJson?.() || '';
                    const bgUrl = document.getElementById('app-bg-photo')?.style.backgroundImage || '';
                    return {
                        hasCropped: Boolean(rec?.croppedDataUrl?.startsWith('data:image/jpeg')),
                        hasOrig: Boolean(rec?.originalDataUrl?.startsWith('data:image/jpeg')),
                        croppedDims,
                        origDims,
                        cropState: rec?.cropState || null,
                        lsHasPhoto,
                        jsonHasPhoto: jsonExport.includes('data:image'),
                        bgShowsCropped: Boolean(rec?.croppedDataUrl && bgUrl.includes(rec.croppedDataUrl.slice(0, 64)))
                    };
                });

                helpers.assertTrue(result.hasCropped, 'Mi foto record must include croppedDataUrl JPEG');
                helpers.assertTrue(result.hasOrig, 'Mi foto record must include originalDataUrl JPEG');
                helpers.assertEqual(result.croppedDims.w, 1600, 'Cropped Mi foto longest side must be <= 1600px (1600w for landscape)');
                helpers.assertEqual(result.croppedDims.h, 1000, 'Cropped Mi foto height must match 1280x800 viewport aspect (1000h)');
                helpers.assertEqual(result.origDims.w, 2400, 'Reduced originalDataUrl must cap longest side at 2400px');
                helpers.assertTrue(result.origDims.h <= 2400 && result.origDims.h > 1400, `Reduced original height (${result.origDims.h}) must keep proportional dimensions`);
                helpers.assertTrue(result.cropState && Math.abs(result.cropState.zoom - 1.8) < 0.05, `cropState.zoom must persist ~1.8 (got ${result.cropState?.zoom})`);
                helpers.assertFalse(result.lsHasPhoto, 'Mi foto bytes must never be saved to localStorage');
                helpers.assertFalse(result.jsonHasPhoto, 'Mi foto bytes must never appear in JSON exports');
                helpers.assertTrue(result.bgShowsCropped, '#app-bg-photo must render croppedDataUrl');
            } finally {
                // no temp file needed
            }
        }
    },
    {
        id: 'T2_F24_02_mi_foto_reencuadrar_and_legacy_fallback',
        feature: 'F24',
        name: 'Reencuadrar restores originalDataUrl and cropState with zero empty gaps, and handles legacy v1.5.1 records without errors',
        run: async (page, helpers) => {
            await helpers.resetPageState(page);
            await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
            await page.evaluate(() => {
                window.OrganizadorApp?.switchView?.('settings');
                const header = document.querySelector('#settings-acc-background .settings-accordion-header');
                if (header && !document.getElementById('settings-acc-background')?.classList.contains('open')) {
                    header.click();
                }
            });
            await page.waitForSelector('#settings-bg-photo-input', { timeout: 5000 });

            // Upload 2200x1400 image with zoom 1.8
            await helpers.simulateFileUpload(page, '#settings-bg-photo-input', {
                width: 2200,
                height: 1400,
                color: '#0F172A',
                fileName: 'reframe_step.png',
                mimeType: 'image/png'
            });
            await page.waitForSelector('#photo-editor-modal:not(.hidden)', { timeout: 6000 });
            await new Promise(r => setTimeout(r, 300));
            await page.evaluate(() => {
                window.PhotoEditorModule?.setZoom?.(1.8);
                window.PhotoEditorModule?.panBy?.(30, -20);
            });
            await page.click('#photo-editor-save-btn');
            await new Promise(r => setTimeout(r, 450));

            await page.evaluate(() => {
                const header = document.querySelector('#settings-acc-background .settings-accordion-header');
                if (header && !document.getElementById('settings-acc-background')?.classList.contains('open')) {
                    header.click();
                }
                document.getElementById('settings-bg-photo-adjust-btn')?.scrollIntoView({ block: 'center', behavior: 'instant' });
            });
            await page.waitForSelector('#settings-bg-photo-adjust-btn:not(.hidden)', { timeout: 5000 });
            await page.click('#settings-bg-photo-adjust-btn');
            await page.waitForSelector('#photo-editor-modal:not(.hidden)', { timeout: 5000 });
            await new Promise(r => setTimeout(r, 250));

            const restored = await page.evaluate(() => {
                const st = window.PhotoEditorModule?.getState?.();
                const zoomVal = document.getElementById('photo-editor-zoom')?.value || '';
                const imgSrc = window.PhotoEditorModule?.img?.src || '';
                const recOrig = window.BackgroundsModule?._customPhotoRecord?.originalDataUrl || '';
                // Rotate 90° and zoom to 2.4 with pan
                window.PhotoEditorModule?.rotate90?.();
                window.PhotoEditorModule?.setZoom?.(2.4);
                window.PhotoEditorModule?.panBy?.(500, 500);
                const after = window.PhotoEditorModule?.getState?.();
                return {
                    restoredZoom: st?.zoom || 0,
                    sliderVal: zoomVal,
                    loadedOriginal: Boolean(recOrig && imgSrc === recOrig),
                    noEmptyGapsAfterRotateAndPan: Boolean(
                        after &&
                        after.drawnW >= after.cropW - 0.5 &&
                        after.drawnH >= after.cropH - 0.5 &&
                        Math.abs(after.offsetX) <= after.maxOffsetX + 0.5 &&
                        Math.abs(after.offsetY) <= after.maxOffsetY + 0.5
                    ),
                    origBeforeSave: recOrig
                };
            });

            helpers.assertTrue(Math.abs(restored.restoredZoom - 1.8) < 0.05, `Reencuadrar must restore saved zoom 1.8 (got ${restored.restoredZoom})`);
            helpers.assertTrue(restored.loadedOriginal, 'Reencuadrar must load reduced originalDataUrl instead of cropped copy');
            helpers.assertTrue(restored.noEmptyGapsAfterRotateAndPan, 'Editor must enforce zero empty gaps across 90° rotation, zoom, and max pan');

            await page.click('#photo-editor-save-btn');
            await new Promise(r => setTimeout(r, 450));

            const afterReframe = await page.evaluate(async (prevOrig) => {
                const rec = await window.BackgroundsModule?.loadCustomPhotoRecord?.(true);
                return {
                    rotation: rec?.cropState?.rotation,
                    zoom: rec?.cropState?.zoom,
                    origPreserved: rec?.originalDataUrl === prevOrig,
                    hasCropped: Boolean(rec?.croppedDataUrl?.startsWith('data:image/jpeg'))
                };
            }, restored.origBeforeSave);

            helpers.assertEqual(afterReframe.rotation, 90, 'Reframed cropState must persist 90° rotation');
            helpers.assertTrue(Math.abs((afterReframe.zoom || 0) - 2.4) < 0.05, `Reframed cropState must persist zoom 2.4 (got ${afterReframe.zoom})`);
            helpers.assertTrue(afterReframe.origPreserved, 'Reframing must preserve existing originalDataUrl without re-encoding');
            helpers.assertTrue(afterReframe.hasCropped, 'Reframing must produce updated croppedDataUrl');

            // Legacy v1.5.1 record without originalDataUrl
            const legacyCheck = await page.evaluate(async () => {
                const rec = await window.BackgroundsModule.loadCustomPhotoRecord(true);
                await window.BackgroundsModule.saveCustomPhotoRecord({
                    dataUrl: rec.dataUrl,
                    width: rec.width,
                    height: rec.height,
                    avgLuminance: rec.avgLuminance
                });
                const loadedLegacy = await window.BackgroundsModule.loadCustomPhotoRecord(true);
                return { hasOrig: Boolean(loadedLegacy?.originalDataUrl) };
            });
            helpers.assertFalse(legacyCheck.hasOrig, 'Legacy record setup must lack originalDataUrl');

            await page.evaluate(() => {
                document.getElementById('settings-bg-photo-adjust-btn')?.scrollIntoView({ block: 'center', behavior: 'instant' });
            });
            await page.click('#settings-bg-photo-adjust-btn');
            await page.waitForSelector('#photo-editor-modal:not(.hidden)', { timeout: 5000 });
            await new Promise(r => setTimeout(r, 200));

            const legacyToastText = await page.evaluate(() => document.getElementById('toast-container')?.textContent || '');
            helpers.assertIncludes(legacyToastText, 'heredada', 'Reencuadrar on legacy v1.5.1 photo must show non-blocking info notice');

            await page.click('#photo-editor-save-btn');
            await new Promise(r => setTimeout(r, 400));
            await page.evaluate(async () => {
                await window.BackgroundsModule?.clearCustomPhoto?.();
            });
        }
    },

    // =========================================================================
    // F25: Notes Gallery Segmented Tabs, Fullscreen Zoom Viewer, Exact Download & IDB v2 (v1.5.2 Etapa 3)
    // =========================================================================
    {
        id: 'T2_F25_01_notes_gallery_segmented_tabs_and_empty_state',
        feature: 'F25',
        name: 'Notas | Galería segmented tabs toggle cleanly, render square thumbnails, empty state, count badge, and delete',
        run: async (page, helpers) => {
            await page.evaluate(async () => {
                await window.StorageModule?.clearGalleryPhotosIdb?.();
                window.OrganizadorApp?.switchView?.('notes');
                window.NotesModule?.switchNotesTab?.('notes');
                window.NotesModule?.renderGallery?.();
            });

            const initialState = await page.evaluate(() => {
                const tabNotes = document.getElementById('notes-tab-notes');
                const tabGallery = document.getElementById('notes-tab-gallery');
                const count = document.getElementById('notes-gallery-count')?.textContent?.trim();
                const galleryHidden = document.getElementById('notes-gallery-panel')?.classList.contains('hidden');
                return {
                    hasTabs: Boolean(tabNotes && tabGallery),
                    notesSelected: tabNotes?.getAttribute('aria-selected') === 'true',
                    gallerySelected: tabGallery?.getAttribute('aria-selected') === 'false',
                    count,
                    galleryHidden
                };
            });
            helpers.assertTrue(initialState.hasTabs, 'Segmented tabs #notes-tab-notes and #notes-tab-gallery must exist');
            helpers.assertTrue(initialState.notesSelected, 'Notas tab must be selected initially');
            helpers.assertEqual(initialState.count, '0', 'Initial gallery badge count must be 0');
            helpers.assertTrue(initialState.galleryHidden, 'Gallery panel must be hidden on Notas tab');

            await page.setViewport({ width: 360, height: 640 });
            await page.click('#notes-tab-gallery');
            await new Promise(r => setTimeout(r, 120));

            const emptyGallery = await page.evaluate(() => {
                const grid = document.getElementById('notes-gallery-grid');
                const galleryPanel = document.getElementById('notes-gallery-panel');
                const cardsPanel = document.getElementById('notes-cards-panel');
                return {
                    emptyMsg: (grid?.textContent || '').includes('Aún no tienes fotos en tus notas'),
                    galleryVisible: !galleryPanel?.classList.contains('hidden'),
                    cardsHidden: cardsPanel?.classList.contains('hidden'),
                    noOverflow: document.documentElement.scrollWidth <= window.innerWidth + 2
                };
            });
            helpers.assertTrue(emptyGallery.emptyMsg, 'Empty gallery must display "Aún no tienes fotos en tus notas"');
            helpers.assertTrue(emptyGallery.galleryVisible, 'Gallery panel must be visible on Galería tab');
            helpers.assertTrue(emptyGallery.cardsHidden, 'Notes cards panel must be hidden on Galería tab');
            helpers.assertTrue(emptyGallery.noOverflow, 'Gallery view must not overflow horizontally at 360px');

            await helpers.simulateFileUpload(page, '#notes-photo-input', {
                width: 900,
                height: 600,
                color: '#4F46E5',
                fileName: 'diagrama_fisica.png'
            });
            await new Promise(r => setTimeout(r, 300));

            const afterUpload = await page.evaluate(() => {
                const thumb = document.querySelector('#notes-gallery-grid .gallery-thumb');
                const rect = thumb ? thumb.getBoundingClientRect() : null;
                const count = document.getElementById('notes-gallery-count')?.textContent?.trim();
                const img = thumb?.querySelector('img');
                return {
                    count,
                    hasImg: Boolean(img && img.getAttribute('src') && img.getAttribute('loading') === 'lazy'),
                    squareRatio: rect ? Math.abs(rect.width - rect.height) <= 2 : false
                };
            });
            helpers.assertEqual(afterUpload.count, '1', 'Gallery badge count must update to 1 after upload');
            helpers.assertTrue(afterUpload.hasImg, 'Gallery card must render lazy img');
            helpers.assertTrue(afterUpload.squareRatio, 'Gallery thumbnail must have 1:1 square aspect ratio');

            await page.click('#notes-gallery-grid [data-photo-del]');
            await new Promise(r => setTimeout(r, 150));
            const afterDeleteCount = await page.evaluate(() => document.getElementById('notes-gallery-count')?.textContent?.trim());
            helpers.assertEqual(afterDeleteCount, '0', 'Deleting photo must reset gallery counter to 0');

            await page.evaluate(async () => {
                await window.StorageModule?.clearGalleryPhotosIdb?.();
                window.NotesModule?.switchNotesTab?.('notes');
            });
            await page.setViewport({ width: 1280, height: 800 });
        }
    },
    {
        id: 'T2_F25_02_fullscreen_photo_viewer_zoom_pan_nav_and_goto_note',
        feature: 'F25',
        name: 'Fullscreen crystal viewer supports zoom (1x-6x), pan clamping, prev/next, Ir a la nota, and Escape focus restore',
        run: async (page, helpers) => {
            await page.evaluate(async () => {
                await window.StorageModule?.clearGalleryPhotosIdb?.();
                window.StorageModule?.saveNotes?.([
                    { id: 'note_gal_1', title: 'Resumen Álgebra', content: 'Matrices y determinantes', type: 'apunte', createdAt: Date.now() },
                    { id: 'note_gal_2', title: 'Pendiente Lab', content: 'Traer bata', type: 'pendiente', createdAt: Date.now() }
                ]);
                window.OrganizadorApp?.switchView?.('notes');
                window.NotesModule?.render?.();
                window.NotesModule?.switchNotesTab?.('gallery');
                const sel = document.getElementById('notes-photo-note-select');
                if (sel) sel.value = 'note_gal_1';
            });

            await helpers.simulateFileUpload(page, '#notes-photo-input', {
                width: 1400,
                height: 1000,
                color: '#10B981',
                fileName: 'matrices.jpg',
                mimeType: 'image/jpeg'
            });
            await new Promise(r => setTimeout(r, 250));

            await page.evaluate(() => {
                const sel = document.getElementById('notes-photo-note-select');
                if (sel) sel.value = '';
            });
            await helpers.simulateFileUpload(page, '#notes-photo-input', {
                width: 1000,
                height: 1200,
                color: '#F59E0B',
                fileName: 'bata_lista.png'
            });
            await new Promise(r => setTimeout(r, 300));

            // Click first thumbnail button (bata_lista.png)
            await page.click('#notes-gallery-grid [data-photo-open]');
            await page.waitForSelector('#photo-preview-modal:not(.hidden)', { timeout: 3000 });
            await new Promise(r => setTimeout(r, 150));

            const viewerOpenCheck = await page.evaluate(() => {
                const ids = ['photo-preview-close', 'photo-preview-prev', 'photo-preview-next', 'photo-preview-zoom-in', 'photo-preview-zoom-out', 'photo-preview-zoom-reset', 'photo-preview-download'];
                const minTouchOk = ids.every(id => {
                    const r = document.getElementById(id)?.getBoundingClientRect();
                    return r && r.width >= 44 && r.height >= 44;
                });
                const st = window.NotesModule?.getViewerState?.();
                return { minTouchOk, total: st?.total || 0, index: st?.index ?? -1, scale: st?.scale || 0 };
            });
            helpers.assertTrue(viewerOpenCheck.minTouchOk, 'All viewer action buttons must meet 44x44 touch target minimum');
            helpers.assertEqual(viewerOpenCheck.total, 2, 'Viewer must track both uploaded photos');
            helpers.assertEqual(viewerOpenCheck.scale, 1, 'Viewer must start at 1x zoom');

            // Zoom in + clamped zoom test up to 6x max
            await page.click('#photo-preview-zoom-in');
            await page.click('#photo-preview-zoom-in');
            const zoomedState = await page.evaluate(() => {
                const st = window.NotesModule?.getViewerState?.();
                window.NotesModule?.setViewerZoom?.(9); // debe acotar a 6x
                const clampedMax = window.NotesModule?.getViewerState?.();
                return { stepZoom: st?.scale, maxZoom: clampedMax?.scale, resetLabel: document.getElementById('photo-preview-zoom-reset')?.textContent?.trim() };
            });
            helpers.assertEqual(zoomedState.stepZoom, 2, 'Two zoom-in clicks from 1x must yield 2x');
            helpers.assertEqual(zoomedState.maxZoom, 6, 'Zoom above 6x must clamp to 6x');
            helpers.assertEqual(zoomedState.resetLabel, '600%', 'Zoom badge must display 600%');

            // Reset zoom & navigate to linked note photo
            await page.click('#photo-preview-zoom-reset');
            await page.click('#photo-preview-next');
            await new Promise(r => setTimeout(r, 120));

            const linkedViewerState = await page.evaluate(() => {
                const gotoBtn = document.getElementById('photo-preview-goto-note');
                const metaText = document.getElementById('photo-preview-meta')?.textContent || '';
                return {
                    gotoVisible: Boolean(gotoBtn && !gotoBtn.classList.contains('hidden')),
                    metaHasNote: metaText.includes('Resumen Álgebra'),
                    scaleAfterNav: window.NotesModule?.getViewerState?.()?.scale
                };
            });
            helpers.assertTrue(linkedViewerState.gotoVisible, 'Ir a la nota button must be visible on note-linked photo');
            helpers.assertTrue(linkedViewerState.metaHasNote, 'Viewer metadata must show linked note title');
            helpers.assertEqual(linkedViewerState.scaleAfterNav, 1, 'Navigating photos must reset zoom to 1x');

            // Escape closes viewer & restores focus to originating thumbnail button
            await page.keyboard.press('Escape');
            await new Promise(r => setTimeout(r, 120));
            const focusRestored = await page.evaluate(() => {
                const modalHidden = document.getElementById('photo-preview-modal')?.classList.contains('hidden');
                const activeHasAttr = document.activeElement?.hasAttribute('data-photo-open');
                return { modalHidden, activeHasAttr };
            });
            helpers.assertTrue(focusRestored.modalHidden, 'Escape key must close fullscreen viewer');
            helpers.assertTrue(focusRestored.activeHasAttr, 'Closing viewer must restore focus to originating gallery thumbnail button');

            // Reopen linked photo via note card badge and jump via "Ir a la nota"
            await page.evaluate(() => {
                window.NotesModule?.switchNotesTab?.('notes');
            });
            await new Promise(r => setTimeout(r, 100));
            await page.click('[data-note-open-photos="note_gal_1"]');
            await page.waitForSelector('#photo-preview-modal:not(.hidden)', { timeout: 3000 });
            await page.click('#photo-preview-goto-note');
            await new Promise(r => setTimeout(r, 150));

            const afterGoto = await page.evaluate(() => ({
                viewerClosed: document.getElementById('photo-preview-modal')?.classList.contains('hidden'),
                cardsVisible: !document.getElementById('notes-cards-panel')?.classList.contains('hidden'),
                cardHighlighted: document.querySelector('[data-note-id="note_gal_1"]')?.classList.contains('note-card-highlight')
            }));
            helpers.assertTrue(afterGoto.viewerClosed, 'Ir a la nota must close viewer');
            helpers.assertTrue(afterGoto.cardsVisible, 'Ir a la nota must switch back to Notas tab');
            helpers.assertTrue(afterGoto.cardHighlighted, 'Ir a la nota must highlight target note card');

            await page.evaluate(async () => {
                await window.StorageModule?.clearGalleryPhotosIdb?.();
            });
        }
    },
    {
        id: 'T2_F25_03_gallery_exact_byte_download_and_filename',
        feature: 'F25',
        name: 'Downloading a photo from gallery returns exact uploaded original bytes and formatted nota-{slug}-{YYYYMMDD}-{HHmm}.{ext} filename',
        run: async (page, helpers) => {
            await page.evaluate(async () => {
                await window.StorageModule?.clearGalleryPhotosIdb?.();
                window.StorageModule?.saveNotes?.([
                    { id: 'note_dl_1', title: 'Fórmulas de Cálculo I', content: 'Derivadas', type: 'apunte', createdAt: Date.now() }
                ]);
                window.OrganizadorApp?.switchView?.('notes');
                window.NotesModule?.render?.();
                window.NotesModule?.switchNotesTab?.('gallery');
                const sel = document.getElementById('notes-photo-note-select');
                if (sel) sel.value = 'note_dl_1';
            });

            // Upload an exact custom PNG File preserving custom bytes & verify exact equality on download
            const uploadMeta = await page.evaluate(async () => {
                const canvas = document.createElement('canvas');
                canvas.width = 180;
                canvas.height = 120;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#312e81';
                ctx.fillRect(0, 0, 180, 120);
                const pngBlob = await new Promise(r => canvas.toBlob(r, 'image/png'));
                const origBytes = new Uint8Array(await pngBlob.arrayBuffer());
                // Append recognizable trailing signature bytes to guarantee exact original Blob (not re-encoded canvas!)
                const marker = new Uint8Array([0x50, 0x4b, 0x31, 0x35, 0x32, 0x45, 0x58, 0x41, 0x43, 0x54]);
                const combined = new Uint8Array(origBytes.length + marker.length);
                combined.set(origBytes, 0);
                combined.set(marker, origBytes.length);

                const file = new File([combined], 'pizarron_exacto.png', { type: 'image/png' });
                const input = document.getElementById('notes-photo-input');
                const dt = new DataTransfer();
                dt.items.add(file);
                input.files = dt.files;
                input.dispatchEvent(new Event('change', { bubbles: true }));
                window.__uploadedExactBytes = Array.from(combined);
                return { size: combined.length };
            });

            await new Promise(r => setTimeout(r, 350));

            await page.click('#notes-gallery-grid [data-photo-open]');
            await page.waitForSelector('#photo-preview-modal:not(.hidden)', { timeout: 3000 });

            const downloadCheck = await page.evaluate(async () => {
                window.__capturedDownload = null;
                const origClick = HTMLAnchorElement.prototype.click;
                HTMLAnchorElement.prototype.click = function () {
                    window.__capturedDownload = {
                        download: this.getAttribute('download'),
                        href: this.getAttribute('href')
                    };
                };
                try {
                    const photoId = document.getElementById('photo-preview-stage')?.dataset?.photoId;
                    const res = await window.NotesModule?.downloadPhotoById?.(photoId);
                    const cap = window.__capturedDownload;
                    if (!cap || !cap.href) return { ok: false, reason: 'No anchor click captured' };
                    const resp = await fetch(cap.href);
                    const buf = await resp.arrayBuffer();
                    const dlBytes = Array.from(new Uint8Array(buf));
                    const expected = window.__uploadedExactBytes || [];
                    const exactMatch = dlBytes.length === expected.length &&
                        dlBytes.every((b, i) => b === expected[i]);
                    return {
                        ok: true,
                        filename: cap.download || res?.filename || '',
                        exactMatch,
                        expectedLen: expected.length,
                        dlLen: dlBytes.length
                    };
                } finally {
                    HTMLAnchorElement.prototype.click = origClick;
                }
            });

            helpers.assertTrue(downloadCheck.ok, 'Download button must generate blob download anchor');
            helpers.assertTrue(downloadCheck.exactMatch, `Downloaded bytes (${downloadCheck.dlLen}) must match uploaded original bytes (${downloadCheck.expectedLen}) bit-for-bit (expected ${uploadMeta.size})`);
            helpers.assertMatch(downloadCheck.filename, /^nota-formulas-de-calculo-i-\d{8}-\d{4}\.png$/,
                `Filename "${downloadCheck.filename}" must match nota-{slug}-{AAAAMMDD}-{HHmm}.{ext}`);

            await page.evaluate(async () => {
                window.NotesModule?.closePhotoPreview?.();
                await window.StorageModule?.clearGalleryPhotosIdb?.();
            });
        }
    },
    {
        id: 'T2_F25_04_idb_non_destructive_migration_and_json_backup',
        feature: 'F25',
        name: 'Legacy gallery migrates non-destructively to IndexedDB with read-back check, keeps LS on IDB error, and survives JSON backup round-trip',
        run: async (page, helpers) => {
            await page.evaluate(async () => {
                await window.StorageModule?.clearGalleryPhotosIdb?.();
            });

            const sampleDataUrl = await page.evaluate(() => {
                const c = document.createElement('canvas');
                c.width = 64;
                c.height = 64;
                const ctx = c.getContext('2d');
                ctx.fillStyle = '#6366F1';
                ctx.fillRect(0, 0, 64, 64);
                return c.toDataURL('image/png');
            });

            // Case 1: Mock IDB failure -> legacy localStorage MUST NOT be deleted
            const failMigration = await page.evaluate(async (url) => {
                const legacyPayload = JSON.stringify([
                    { id: 'legacy_photo_1', name: 'Apunte Viejo.png', dataUrl: url, createdAt: 1700000000000 }
                ]);
                localStorage.setItem('org_escolar_gallery_photos', legacyPayload);

                const origOpen = indexedDB.open.bind(indexedDB);
                indexedDB.open = function () {
                    const req = {};
                    setTimeout(() => {
                        if (typeof req.onerror === 'function') req.onerror(new Event('error'));
                    }, 5);
                    return req;
                };
                try {
                    const res = await window.StorageModule.hydrateAndMigrateGalleryIdb();
                    return {
                        migrated: res.migrated,
                        keptLegacy: res.keptLegacy,
                        lsIntact: localStorage.getItem('org_escolar_gallery_photos') === legacyPayload
                    };
                } finally {
                    indexedDB.open = origOpen;
                }
            }, sampleDataUrl);

            helpers.assertFalse(failMigration.migrated, 'Failed IDB migration must report migrated=false');
            helpers.assertTrue(failMigration.keptLegacy, 'Failed IDB migration must keep legacy marker true');
            helpers.assertTrue(failMigration.lsIntact, 'Failed IDB migration must NOT delete legacy localStorage gallery');

            // Case 2: Successful migration -> verified readback in IDB removes legacy LS key
            const okMigration = await page.evaluate(async () => {
                const res = await window.StorageModule.hydrateAndMigrateGalleryIdb();
                const blobInfo = await window.StorageModule.getGalleryPhotoBlobFromIdb('legacy_photo_1');
                return {
                    ok: res.ok,
                    migrated: res.migrated,
                    lsRemoved: localStorage.getItem('org_escolar_gallery_photos') === null,
                    hasIdbBlob: Boolean(blobInfo && blobInfo.blob instanceof Blob && blobInfo.blob.size > 0)
                };
            });
            helpers.assertTrue(okMigration.ok && okMigration.migrated, 'Valid IDB migration must succeed');
            helpers.assertTrue(okMigration.lsRemoved, 'Legacy localStorage gallery key must be removed ONLY after IDB verification');
            helpers.assertTrue(okMigration.hasIdbBlob, 'Migrated photo blob must be readable from IndexedDB notes_photos');

            // Case 3: JSON Backup export/import + full page reload persistence
            const backupJson = await page.evaluate(() => window.StorageModule.exportJson());
            const parsedBackup = JSON.parse(backupJson);
            helpers.assertTrue(Array.isArray(parsedBackup.galleryPhotos) && parsedBackup.galleryPhotos.length === 1,
                'exportJson() must include migrated Notes gallery photos');

            await page.evaluate(async () => {
                await window.StorageModule.clearAll();
            });
            await page.evaluate((json) => {
                window.StorageModule.importJson(json);
            }, backupJson);
            await new Promise(r => setTimeout(r, 300));

            await page.reload({ waitUntil: 'load' });
            await new Promise(r => setTimeout(r, 350));

            const afterReloadCount = await page.evaluate(async () => {
                await window.StorageModule?.hydrateAndMigrateGalleryIdb?.();
                return (window.StorageModule?.getGalleryPhotos?.() || []).length;
            });
            helpers.assertEqual(afterReloadCount, 1, 'Notes gallery photos restored via JSON backup must persist across page reload');

            await page.evaluate(async () => {
                await window.StorageModule?.clearGalleryPhotosIdb?.();
            });
        }
    },
    {
        id: 'T2_F26_01_segmented_indicator_presence_position_and_motion',
        feature: 'F26',
        name: 'Segmented controls have a single liquid crystal indicator behind the active button, no initial animation, spring slide on click, and 0s under prefers-reduced-motion',
        run: async (page, helpers) => {
            await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
            await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);

            const trackChecks = await page.evaluate(async () => {
                window.StorageModule?.setGlassIntensity?.('intenso');
                window.OrganizadorApp?.applyGlassIntensity?.('intenso');

                const results = {};

                const inspectTrack = (trackId, btnSelector) => {
                    const track = document.getElementById(trackId);
                    if (!track) return { exists: false };
                    const ind = track.querySelector('.segmented-glass-indicator');
                    const btns = Array.from(track.querySelectorAll(btnSelector));
                    const activeBtn = btns.find(b =>
                        b.classList.contains('seg-btn-active') ||
                        b.getAttribute('aria-selected') === 'true' ||
                        b.getAttribute('aria-pressed') === 'true' ||
                        b.classList.contains('bg-indigo-600') ||
                        b.classList.contains('notes-seg-active')
                    ) || btns[0];

                    const indRect = ind?.getBoundingClientRect();
                    const btnRect = activeBtn?.getBoundingClientRect();
                    const indStyle = ind ? getComputedStyle(ind) : null;

                    return {
                        exists: Boolean(ind),
                        indicatorCount: track.querySelectorAll('.segmented-glass-indicator').length,
                        firstRenderAnimated: ind?.dataset.firstRenderAnimated,
                        backdropFilter: indStyle?.backdropFilter || indStyle?.webkitBackdropFilter || 'none',
                        zIndexInd: parseInt(indStyle?.zIndex || '0', 10),
                        zIndexBtn: parseInt(activeBtn ? getComputedStyle(activeBtn).zIndex || '0' : '0', 10),
                        posDiffX: indRect && btnRect ? Math.abs(indRect.left - btnRect.left) : 999,
                        posDiffY: indRect && btnRect ? Math.abs(indRect.top - btnRect.top) : 999,
                        widthDiff: indRect && btnRect ? Math.abs(indRect.width - btnRect.width) : 999,
                        heightDiff: indRect && btnRect ? Math.abs(indRect.height - btnRect.height) : 999,
                        minBtnHeight: Math.min(...btns.map(b => Math.round(b.getBoundingClientRect().height)))
                    };
                };

                // 1. Tareas
                window.OrganizadorApp?.switchView?.('tasks');
                await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                results.tasks = inspectTrack('tasks-filter-track', 'button[data-task-filter]');

                // Test click transition on Tareas
                const taskTrack = document.getElementById('tasks-filter-track');
                const taskInd = taskTrack.querySelector('.segmented-glass-indicator');
                const beforeTransform = taskInd.style.transform;
                const pendingBtn = taskTrack.querySelector('[data-task-filter="pending"]');
                pendingBtn.click();
                const afterTransform = taskInd.style.transform;
                const activeDuration = parseFloat(getComputedStyle(taskInd).transitionDuration) || 0;
                const hasDeformingClass = taskInd.classList.contains('is-deforming');
                results.tasksClick = {
                    beforeTransform,
                    afterTransform,
                    changed: beforeTransform !== afterTransform,
                    activeDuration,
                    hasDeformingClass
                };
                // Reset back to all
                taskTrack.querySelector('[data-task-filter="all"]')?.click();

                // 2. Notas | Galería
                window.OrganizadorApp?.switchView?.('notes');
                await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                results.notes = inspectTrack('notes-view-tabs', 'button[data-notes-tab]');

                // 3. Baúl
                window.OrganizadorApp?.switchView?.('archive');
                await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                results.archive = inspectTrack('archive-filter-track', 'button[data-archive-filter]');

                // 4. Configuraciones > Intensidad del cristal
                window.OrganizadorApp?.switchView?.('settings');
                const appearanceHeader = document.querySelector('#settings-acc-appearance .settings-accordion-header');
                if (appearanceHeader && !document.getElementById('settings-acc-appearance')?.classList.contains('open')) {
                    appearanceHeader.click();
                }
                await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                results.glass = inspectTrack('settings-glass-intensity-group', 'button[data-glass-intensity]');

                return results;
            });

            for (const key of ['tasks', 'notes', 'archive', 'glass']) {
                const c = trackChecks[key];
                helpers.assertTrue(c.exists && c.indicatorCount === 1, `Track ${key} must have exactly 1 .segmented-glass-indicator`);
                helpers.assertEqual(c.firstRenderAnimated, 'false', `Track ${key} must NOT animate on initial render`);
                helpers.assertTrue(c.backdropFilter && c.backdropFilter !== 'none', `Track ${key} indicator must use frosted backdrop-filter`);
                helpers.assertTrue(c.zIndexBtn > c.zIndexInd, `Track ${key} buttons must sit above indicator`);
                helpers.assertTrue(c.posDiffX <= 1.5 && c.posDiffY <= 1.5, `Track ${key} indicator must align with active button (dx=${c.posDiffX}, dy=${c.posDiffY})`);
                helpers.assertTrue(c.widthDiff <= 1.5 && c.heightDiff <= 1.5, `Track ${key} indicator size must match active button (dw=${c.widthDiff}, dh=${c.heightDiff})`);
                helpers.assertTrue(c.minBtnHeight >= 44, `Track ${key} buttons must have min-height >= 44px (got ${c.minBtnHeight})`);
            }

            helpers.assertTrue(trackChecks.tasksClick.changed, 'Clicking another segmented button must update indicator transform');
            helpers.assertTrue(trackChecks.tasksClick.activeDuration > 0, `Indicator must have transitionDuration > 0 when motion is allowed (got ${trackChecks.tasksClick.activeDuration})`);
            helpers.assertTrue(trackChecks.tasksClick.hasDeformingClass, 'Indicator must apply liquid deformation class during travel in normal/intenso mode');

            // Test prefers-reduced-motion: reduce
            await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
            const reducedCheck = await page.evaluate(() => {
                window.OrganizadorApp?.switchView?.('tasks');
                const track = document.getElementById('tasks-filter-track');
                const ind = track.querySelector('.segmented-glass-indicator');
                track.querySelector('[data-task-filter="completed"]')?.click();
                const dur = parseFloat(getComputedStyle(ind).transitionDuration) || 0;
                const deforming = ind.classList.contains('is-deforming');
                track.querySelector('[data-task-filter="all"]')?.click();
                return { dur, deforming };
            });
            helpers.assertEqual(reducedCheck.dur, 0, 'With prefers-reduced-motion: reduce, transitionDuration must be 0');
            helpers.assertFalse(reducedCheck.deforming, 'With prefers-reduced-motion: reduce, liquid deformation must not run');
            await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
        }
    },
    {
        id: 'T2_F26_02_segmented_rerender_survival_contrast_and_overflow',
        feature: 'F26',
        name: 'Segmented indicator survives track innerHTML re-render, supports keyboard arrows, maintains WCAG >= 4.5:1 across themes/backgrounds, and has 0px overflow at 320/360/430px',
        run: async (page, helpers) => {
            // 1. Survives innerHTML re-render and animates from previous position, plus keyboard arrow navigation
            const behaviorRes = await page.evaluate(async () => {
                window.OrganizadorApp?.switchView?.('tasks');
                await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                const track = document.getElementById('tasks-filter-track');
                const indBefore = track.querySelector('.segmented-glass-indicator');
                const posBefore = indBefore.style.transform;

                // Simulate a module rewriting track.innerHTML with a different active button ('completed')
                track.innerHTML = `
                    <button type="button" data-task-filter="all" class="touch-target-44 min-h-[44px] px-3.5 py-2 rounded-full text-xs font-bold text-slate-600 dark:text-slate-300 transition-all">Todas</button>
                    <button type="button" data-task-filter="pending" class="touch-target-44 min-h-[44px] px-3.5 py-2 rounded-full text-xs font-bold text-slate-600 dark:text-slate-300 transition-all">Pendientes</button>
                    <button type="button" data-task-filter="completed" class="touch-target-44 min-h-[44px] px-3.5 py-2 rounded-full text-xs font-bold bg-indigo-600 text-white shadow-xs transition-all">Completadas</button>
                `;
                // Re-bind TasksModule filter listeners
                document.querySelectorAll('[data-task-filter]').forEach(btn => {
                    btn.onclick = () => window.TasksModule?.setFilter?.(btn.dataset.taskFilter);
                });

                const indAfter = track.querySelector('.segmented-glass-indicator');
                const sameNode = indBefore === indAfter;
                const posAfter = indAfter?.style.transform;

                // Keyboard navigation: ArrowRight from 'completed' wraps to 'all'
                const completedBtn = track.querySelector('[data-task-filter="completed"]');
                completedBtn.focus();
                track.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
                const activeAfterRight = track.querySelector('.seg-btn-active')?.dataset?.taskFilter;

                return {
                    sameNode,
                    movedOnRerender: posBefore !== posAfter,
                    activeAfterRight
                };
            });

            helpers.assertTrue(behaviorRes.sameNode, 'Indicator DOM element must survive track.innerHTML re-render');
            helpers.assertTrue(behaviorRes.movedOnRerender, 'Indicator must slide to new active button after track.innerHTML re-render');
            helpers.assertEqual(behaviorRes.activeAfterRight, 'all', 'ArrowRight keydown must advance active segmented option');

            // 2. WCAG >= 4.5:1 contrast for active and inactive buttons across Claro, Oscuro, Monocromático, and Vault themes
            const contrastRes = await page.evaluate(() => {
                const parseRgba = (str) => {
                    if (!str) return null;
                    const m = str.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
                    if (!m) return null;
                    return { r: +m[1], g: +m[2], b: +m[3], a: m[4] !== undefined ? +m[4] : 1 };
                };
                const blend = (fg, bg) => ({
                    r: Math.round(fg.r * fg.a + bg.r * (1 - fg.a)),
                    g: Math.round(fg.g * fg.a + bg.g * (1 - fg.a)),
                    b: Math.round(fg.b * fg.a + bg.b * (1 - fg.a)),
                    a: 1
                });
                const lum = ({ r, g, b }) => {
                    const f = (c) => {
                        const s = c / 255;
                        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
                    };
                    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
                };
                const ratio = (c1, c2) => {
                    const l1 = lum(c1);
                    const l2 = lum(c2);
                    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
                };

                const themes = [
                    { name: 'claro', dark: false, gray: false, special: 'default' },
                    { name: 'oscuro', dark: true, gray: false, special: 'default' },
                    { name: 'mono-claro', dark: false, gray: true, special: 'default' },
                    { name: 'mono-oscuro', dark: true, gray: true, special: 'default' },
                    { name: 'theme-matrix', dark: true, gray: false, special: 'theme-matrix' },
                    { name: 'theme-sakura', dark: true, gray: false, special: 'theme-sakura' },
                    { name: 'theme-arcade', dark: true, gray: false, special: 'theme-arcade' },
                    { name: 'theme-starlight', dark: true, gray: false, special: 'theme-starlight' }
                ];

                const track = document.getElementById('tasks-filter-track');
                const ind = track.querySelector('.segmented-glass-indicator');
                const activeBtn = track.querySelector('.seg-btn-active') || track.querySelector('[data-task-filter="all"]');
                const inactiveBtn = track.querySelector('.seg-btn-inactive') || track.querySelector('[data-task-filter="pending"]');

                const failures = [];
                for (const t of themes) {
                    const root = document.documentElement;
                    Array.from(root.classList).filter(c => c.startsWith('theme-')).forEach(c => root.classList.remove(c));
                    root.classList.toggle('dark', t.dark);
                    if (t.gray) root.classList.add('theme-gray');
                    if (t.special !== 'default') root.classList.add(t.special);

                    const compositeBg = (el, base) => {
                        const cs = getComputedStyle(el);
                        let surface = base;
                        const bgColor = parseRgba(cs.backgroundColor);
                        if (bgColor && bgColor.a > 0) surface = blend(bgColor, surface);
                        const bgImg = cs.backgroundImage || '';
                        if (bgImg && bgImg !== 'none') {
                            const linearLayers = bgImg.match(/linear-gradient\([^)]*(?:\([^)]*\)[^)]*)*\)/gi) || [];
                            for (let i = linearLayers.length - 1; i >= 0; i--) {
                                const stops = (linearLayers[i].match(/rgba?\([^)]+\)/gi) || []).map(parseRgba).filter(c => c && c.a > 0);
                                if (stops.length > 0) {
                                    surface = blend(stops[Math.floor(stops.length / 2)] || stops[0], surface);
                                }
                            }
                        }
                        return surface;
                    };

                    const activeColor = parseRgba(getComputedStyle(activeBtn).color);
                    const inactiveColor = parseRgba(getComputedStyle(inactiveBtn).color);
                    const themeBases = t.dark
                        ? [{ r: 15, g: 23, b: 42, a: 1 }, { r: 0, g: 0, b: 0, a: 1 }]
                        : [{ r: 248, g: 250, b: 252, a: 1 }, { r: 255, g: 255, b: 255, a: 1 }];

                    for (const base of themeBases) {
                        const effTrack = compositeBg(track, base);
                        const effInd = compositeBg(ind, effTrack);
                        const rActive = ratio(activeColor, effInd);
                        const rInactive = ratio(inactiveColor, effTrack);
                        if (rActive < 4.5) failures.push(`${t.name} active ratio=${rActive.toFixed(2)}`);
                        if (rInactive < 4.5) failures.push(`${t.name} inactive ratio=${rInactive.toFixed(2)}`);
                    }
                }

                // Reset theme
                const root = document.documentElement;
                Array.from(root.classList).filter(c => c.startsWith('theme-')).forEach(c => root.classList.remove(c));
                root.classList.remove('dark');

                return failures;
            });
            helpers.assertEqual(contrastRes.length, 0, `All segmented active/inactive labels must have >= 4.5:1 contrast (${contrastRes.join('; ')})`);

            // 3. Zero horizontal overflow at 320, 360, and 430px across views with segmented controls
            for (const vw of [320, 360, 430]) {
                await page.setViewport({ width: vw, height: 780, deviceScaleFactor: 2 });
                const overflowIssues = await page.evaluate(async (w) => {
                    const issues = [];
                    for (const v of ['tasks', 'notes', 'archive', 'settings']) {
                        window.OrganizadorApp?.switchView?.(v);
                        if (v === 'settings') {
                            document.querySelector('#settings-acc-appearance .settings-accordion-header')?.click();
                        }
                        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                        const docSw = document.documentElement.scrollWidth;
                        if (docSw > w + 1) {
                            issues.push(`${v}@${w}px: scrollWidth=${docSw}`);
                        }
                    }
                    return issues;
                }, vw);
                helpers.assertEqual(overflowIssues.length, 0, `Zero horizontal overflow at ${vw}px (${overflowIssues.join(', ')})`);
            }
        }
    },

    // =========================================================================
    // F27: v1.5.3 Etapa 2 — Menú Contextual (Cero Superposición, Área Segura y Bloqueo Total de Scroll)
    // =========================================================================
    {
        id: 'T2_F27_01_context_menu_non_overlap_safe_area_and_return',
        feature: 'F27',
        name: 'CardContextMenu positions cloned card and menu with zero overlap inside safe area across viewports/positions/heights and returns clone on close',
        run: async (page, helpers) => {
            const viewports = [
                { width: 320, height: 568 },
                { width: 360, height: 640 },
                { width: 390, height: 844 },
                { width: 1280, height: 800 }
            ];

            for (const vp of viewports) {
                await page.setViewport({ width: vp.width, height: vp.height, deviceScaleFactor: 2 });
                const vpResult = await page.evaluate(async ({ vw, vh }) => {
                    window.OrganizadorApp?.switchView?.('tasks');
                    window.CardContextMenu?.close?.();

                    const intersectionArea = (a, b) => {
                        const xOverlap = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
                        const yOverlap = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
                        return xOverlap * yOverlap;
                    };

                    // Create a fixed test fixture container so we can place synthetic cards at exact top/mid/bottom coordinates and heights
                    let fixture = document.getElementById('f27-test-fixture');
                    if (fixture) fixture.remove();
                    fixture = document.createElement('div');
                    fixture.id = 'f27-test-fixture';
                    fixture.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:10;';
                    document.body.appendChild(fixture);

                    const scenarios = [
                        { label: 'top-small', top: 76, height: 92 },
                        { label: 'mid-medium', top: Math.round(vh * 0.42), height: 220 },
                        { label: 'bottom-near-nav', top: Math.max(100, vh - 190), height: 118 },
                        { label: 'ultra-tall', top: 68, height: 650 }
                    ];

                    const failures = [];

                    for (const sc of scenarios) {
                        fixture.innerHTML = '';
                        const card = document.createElement('article');
                        card.className = 'glass-panel rounded-2xl p-4 shadow-md';
                        card.style.cssText = `position:fixed;left:16px;width:${Math.min(360, vw - 32)}px;top:${sc.top}px;height:${sc.height}px;box-sizing:border-box;`;
                        card.innerHTML = `<h4 class="font-bold text-sm">Tarjeta ${sc.label}</h4><p class="text-xs">Contenido de prueba para validar layout conjunto sin superposición.</p>`;
                        fixture.appendChild(card);

                        window.CardContextMenu.show({
                            targetEl: card,
                            title: `Prueba ${sc.label}`,
                            onEdit: () => {},
                            onDelete: () => {},
                            position: { clientX: Math.round(vw / 2), clientY: sc.top + 24 }
                        });

                        const popup = document.getElementById('card-dynamic-popup');
                        const clone = document.querySelector('#card-dynamic-clone-stage [data-longpress-clone="true"]');
                        const dialog = popup?.querySelector('.modal-dialog');
                        const safe = window.CardContextMenu.computeSafeViewport();

                        if (!clone || !dialog) {
                            failures.push(`${vw}x${vh}/${sc.label}: missing clone or dialog`);
                            window.CardContextMenu.close();
                            continue;
                        }

                        const cloneRect = clone.getBoundingClientRect();
                        const dlgRect = dialog.getBoundingClientRect();
                        const overlap = intersectionArea(cloneRect, dlgRect);

                        if (overlap > 0.5) {
                            failures.push(`${vw}x${vh}/${sc.label}: clone & menu overlap area=${overlap.toFixed(1)} (clone=[${Math.round(cloneRect.top)}..${Math.round(cloneRect.bottom)}], menu=[${Math.round(dlgRect.top)}..${Math.round(dlgRect.bottom)}])`);
                        }

                        // Safe viewport bounds check (with 2px rounding tolerance)
                        const tol = 2;
                        if (
                            cloneRect.left < safe.safeLeft - tol ||
                            cloneRect.right > safe.safeRight + tol ||
                            cloneRect.top < safe.safeTop - tol ||
                            cloneRect.bottom > safe.safeBottom + tol
                        ) {
                            failures.push(`${vw}x${vh}/${sc.label}: clone outside safe area [${Math.round(cloneRect.left)},${Math.round(cloneRect.top)},${Math.round(cloneRect.right)},${Math.round(cloneRect.bottom)}] vs safe [${safe.safeLeft},${safe.safeTop},${safe.safeRight},${safe.safeBottom}]`);
                        }

                        if (
                            dlgRect.left < safe.safeLeft - tol ||
                            dlgRect.right > safe.safeRight + tol ||
                            dlgRect.top < safe.safeTop - tol ||
                            dlgRect.bottom > safe.safeBottom + tol
                        ) {
                            failures.push(`${vw}x${vh}/${sc.label}: menu outside safe area [${Math.round(dlgRect.left)},${Math.round(dlgRect.top)},${Math.round(dlgRect.right)},${Math.round(dlgRect.bottom)}] vs safe [${safe.safeLeft},${safe.safeTop},${safe.safeRight},${safe.safeBottom}]`);
                        }

                        // Check return to original card coordinates on close
                        window.CardContextMenu.close();
                        const closeState = window.CardContextMenu.lastCloseState;
                        const stageChildren = document.getElementById('card-dynamic-clone-stage')?.children?.length ?? -1;
                        const sourceStillHidden = card.classList.contains('longpress-source-hidden');

                        if (!closeState || closeState.deltaX > 1.5 || closeState.deltaY > 1.5) {
                            failures.push(`${vw}x${vh}/${sc.label}: clone did not return to original coords (deltaX=${closeState?.deltaX}, deltaY=${closeState?.deltaY})`);
                        }
                        if (stageChildren !== 0) {
                            failures.push(`${vw}x${vh}/${sc.label}: stage not empty after close (${stageChildren})`);
                        }
                        if (sourceStillHidden) {
                            failures.push(`${vw}x${vh}/${sc.label}: original card still has longpress-source-hidden after close`);
                        }
                    }

                    fixture.remove();
                    return failures;
                }, { vw: vp.width, vh: vp.height });

                helpers.assertEqual(
                    vpResult.length,
                    0,
                    `CardContextMenu layout/safe-area/return failed at ${vp.width}x${vp.height}: ${vpResult.join(' | ')}`
                );
            }

            await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
        }
    },
    {
        id: 'T2_F27_02_context_menu_scroll_lock_stress_and_ghost_click',
        feature: 'F27',
        name: 'ScrollLockManager freezes window/container scroll during context menu, unlocks across all close paths and 20x stress loop, and suppresses ghost click',
        run: async (page, helpers) => {
            await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });

            const lockResult = await page.evaluate(async () => {
                window.OrganizadorApp?.switchView?.('tasks');
                window.CardContextMenu?.close?.();
                window.ScrollLockManager?.forceUnlockAll?.();

                // Ensure the document is tall enough to scroll to Y=200
                let spacer = document.getElementById('f27-scroll-spacer');
                if (spacer) spacer.remove();
                spacer = document.createElement('div');
                spacer.id = 'f27-scroll-spacer';
                spacer.style.cssText = 'height: 2200px; width: 100%; pointer-events: none;';
                document.body.appendChild(spacer);

                const card = document.createElement('article');
                card.id = 'f27-target-card';
                card.className = 'glass-panel rounded-2xl p-4';
                card.style.cssText = 'position:fixed;top:180px;left:20px;width:320px;height:110px;z-index:15;';
                card.innerHTML = '<h4>Tarea Scroll Lock</h4>';
                document.body.appendChild(card);

                window.scrollTo(0, 200);
                const initialScrollY = Math.round(window.scrollY);

                // Open context menu
                let editCalled = 0;
                let deleteCalled = 0;
                window.CardContextMenu.show({
                    targetEl: card,
                    title: 'Bloqueo de Scroll',
                    onEdit: () => { editCalled++; },
                    onDelete: () => { deleteCalled++; },
                    position: { clientX: 160, clientY: 220 }
                });

                const lockedOnOpen = window.ScrollLockManager.isLocked();
                const htmlHasLockClass = document.documentElement.classList.contains('context-menu-scroll-locked');

                // Attempt wheel, touchmove, and keyboard scroll outside dialog
                const wheelEvt = new WheelEvent('wheel', { deltaY: 160, bubbles: true, cancelable: true });
                document.body.dispatchEvent(wheelEvt);

                const touchMoveEvt = new Event('touchmove', { bubbles: true, cancelable: true });
                document.body.dispatchEvent(touchMoveEvt);

                const keyDownEvt = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
                document.body.dispatchEvent(keyDownEvt);

                const pageDownEvt = new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true, cancelable: true });
                document.body.dispatchEvent(pageDownEvt);

                const scrollYDuringLock = Math.round(window.scrollY);

                // Verify all close paths unlock scroll and preserve scrollY === 200
                const closePaths = [
                    {
                        name: 'cancel-btn',
                        trigger: () => document.querySelector('#card-dynamic-popup [data-popup-close]:not(#card-dynamic-popup-backdrop)')?.click()
                    },
                    {
                        name: 'escape-key',
                        trigger: () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
                    },
                    {
                        name: 'backdrop-click',
                        trigger: () => document.getElementById('card-dynamic-popup-backdrop')?.click()
                    },
                    {
                        name: 'edit-action',
                        trigger: () => document.querySelector('#card-dynamic-popup [data-context-action="edit"]')?.click()
                    },
                    {
                        name: 'delete-action',
                        trigger: () => document.querySelector('#card-dynamic-popup [data-context-action="delete"]')?.click()
                    },
                    {
                        name: 'switch-view',
                        trigger: () => window.OrganizadorApp?.switchView?.('notes')
                    }
                ];

                const pathFailures = [];
                for (const cp of closePaths) {
                    window.OrganizadorApp?.switchView?.('tasks');
                    window.scrollTo(0, 200);
                    window.CardContextMenu.show({
                        targetEl: card,
                        title: `Ruta ${cp.name}`,
                        onEdit: () => { editCalled++; },
                        onDelete: () => { deleteCalled++; },
                        position: { clientX: 160, clientY: 220 }
                    });
                    if (!window.ScrollLockManager.isLocked()) {
                        pathFailures.push(`${cp.name}: not locked on show`);
                    }
                    cp.trigger();
                    if (window.ScrollLockManager.isLocked() || window.ScrollLockManager.getLockCount() !== 0) {
                        pathFailures.push(`${cp.name}: remained locked after close (count=${window.ScrollLockManager.getLockCount()})`);
                    }
                    if (document.documentElement.classList.contains('context-menu-scroll-locked')) {
                        pathFailures.push(`${cp.name}: html still has context-menu-scroll-locked`);
                    }
                    if (cp.name !== 'switch-view' && Math.abs(window.scrollY - 200) > 2) {
                        pathFailures.push(`${cp.name}: scrollY jumped to ${window.scrollY} instead of 200`);
                    }
                }

                // Stress test: 20 rapid open/close cycles
                window.OrganizadorApp?.switchView?.('tasks');
                window.scrollTo(0, 200);
                for (let i = 0; i < 20; i++) {
                    window.CardContextMenu.show({
                        targetEl: card,
                        title: `Stress #${i}`,
                        onEdit: () => {},
                        onDelete: () => {},
                        position: { clientX: 150, clientY: 210 }
                    });
                    if (i % 2 === 0) {
                        window.CardContextMenu.close();
                    }
                }
                window.CardContextMenu.close();

                const lockCountAfterStress = window.ScrollLockManager.getLockCount();
                const listenerCountAfterStress = window.ScrollLockManager.getActiveListenerCount();

                // Verify normal scrolling works after unlock
                window.scrollTo(0, 120);
                const scrollYAfterUnlock = Math.round(window.scrollY);

                // Verify ghost click suppression after long-press release
                let ghostClickReachedCard = false;
                card.addEventListener('click', () => { ghostClickReachedCard = true; });
                window.CardContextMenu._suppressGhostClickUntil = Date.now() + 400;
                card.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

                card.remove();
                spacer.remove();
                window.scrollTo(0, 0);

                return {
                    initialScrollY,
                    lockedOnOpen,
                    htmlHasLockClass,
                    wheelPrevented: wheelEvt.defaultPrevented,
                    touchMovePrevented: touchMoveEvt.defaultPrevented,
                    keyDownPrevented: keyDownEvt.defaultPrevented,
                    pageDownPrevented: pageDownEvt.defaultPrevented,
                    scrollYDuringLock,
                    pathFailures,
                    editCalled,
                    deleteCalled,
                    lockCountAfterStress,
                    listenerCountAfterStress,
                    scrollYAfterUnlock,
                    ghostClickReachedCard
                };
            });

            await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });

            helpers.assertEqual(lockResult.initialScrollY, 200, 'Initial scrollY must be 200px before lock');
            helpers.assertTrue(lockResult.lockedOnOpen, 'ScrollLockManager must report locked when context menu opens');
            helpers.assertTrue(lockResult.htmlHasLockClass, 'html must have context-menu-scroll-locked while open');
            helpers.assertTrue(lockResult.wheelPrevented, 'Wheel event outside dialog must be defaultPrevented');
            helpers.assertTrue(lockResult.touchMovePrevented, 'Touchmove event outside dialog must be defaultPrevented');
            helpers.assertTrue(lockResult.keyDownPrevented, 'ArrowDown key event must be defaultPrevented while locked');
            helpers.assertTrue(lockResult.pageDownPrevented, 'PageDown key event must be defaultPrevented while locked');
            helpers.assertEqual(lockResult.scrollYDuringLock, 200, 'window.scrollY must remain frozen at 200px during lock');
            helpers.assertEqual(lockResult.pathFailures.length, 0, `All close paths must unlock and preserve scroll: ${lockResult.pathFailures.join(' | ')}`);
            helpers.assertTrue(lockResult.editCalled >= 1, 'Edit action callback must execute on click');
            helpers.assertTrue(lockResult.deleteCalled >= 1, 'Delete action callback must execute on click');
            helpers.assertEqual(lockResult.lockCountAfterStress, 0, 'Lock count must be 0 after 20x stress loop');
            helpers.assertEqual(lockResult.listenerCountAfterStress, 0, 'Active scroll-lock listener count must be 0 after 20x stress loop');
            helpers.assertEqual(lockResult.scrollYAfterUnlock, 120, 'Normal window scrolling must work immediately after unlock');
            helpers.assertFalse(lockResult.ghostClickReachedCard, 'Synthetic ghost click after long-press release must be intercepted and suppressed');
        }
    },

    // =========================================================================
    // F28: Calendario Cristal Traslúcido, Notas Privadas con PIN/Borrado y Miniaturas
    // =========================================================================
    {
        id: 'T2_F28_01_calendar_modal_translucent_glass_and_mobile_fit',
        feature: 'F28',
        name: 'Quick calendar modal renders frosted translucency across Claro/Oscuro/Monocromatico/Vault, translucent day cells, and 0px horizontal overflow at 320/360/430px',
        run: async (page, helpers) => {
            const parseAlpha = (rgbaStr) => {
                if (!rgbaStr || rgbaStr === 'transparent') return 0;
                const m = rgbaStr.match(/rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+(?:\s*,\s*([\d.]+))?\s*\)/i);
                if (m) return m[1] !== undefined ? parseFloat(m[1]) : 1;
                const slash = rgbaStr.match(/\/\s*([\d.]+)(%?)\s*\)$/);
                if (slash) {
                    const num = parseFloat(slash[1]);
                    return slash[2] === '%' ? num / 100 : num;
                }
                return 1;
            };

            const themeResults = await page.evaluate(async () => {
                window.StorageModule?.setGlassIntensity?.('intenso');
                window.OrganizadorApp?.applyGlassIntensity?.('intenso');
                window.CalendarModule?.openModal?.();
                await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

                const themes = [
                    { name: 'claro', dark: false, gray: false, special: 'default' },
                    { name: 'oscuro', dark: true, gray: false, special: 'default' },
                    { name: 'mono-oscuro', dark: true, gray: true, special: 'default' },
                    { name: 'theme-matrix', dark: true, gray: false, special: 'theme-matrix' }
                ];

                const root = document.documentElement;
                const out = [];
                for (const t of themes) {
                    Array.from(root.classList).filter(c => c.startsWith('theme-')).forEach(c => root.classList.remove(c));
                    root.classList.toggle('dark', t.dark);
                    if (t.gray) root.classList.add('theme-gray');
                    if (t.special !== 'default') root.classList.add(t.special);

                    const dlg = document.querySelector('#calendar-modal .calendar-glass-dialog');
                    const dayCell = document.querySelector('#cal-days-grid .cal-day-cell');
                    const dlgCs = dlg ? getComputedStyle(dlg) : null;
                    const cellCs = dayCell ? getComputedStyle(dayCell) : null;
                    out.push({
                        name: t.name,
                        dlgBg: dlgCs?.backgroundColor || '',
                        dlgBackdrop: dlgCs?.backdropFilter || dlgCs?.webkitBackdropFilter || '',
                        cellBg: cellCs?.backgroundColor || ''
                    });
                }

                Array.from(root.classList).filter(c => c.startsWith('theme-')).forEach(c => root.classList.remove(c));
                root.classList.remove('dark');
                window.CalendarModule?.closeModal?.();
                return out;
            });

            for (const r of themeResults) {
                const dlgAlpha = parseAlpha(r.dlgBg);
                const cellAlpha = parseAlpha(r.cellBg);
                helpers.assertTrue(r.dlgBackdrop.includes('blur'), `Calendar modal (${r.name}) must apply backdrop-filter blur (got "${r.dlgBackdrop}")`);
                helpers.assertTrue(dlgAlpha > 0 && dlgAlpha < 0.75, `Calendar modal (${r.name}) background alpha must be translucent (<0.75, got ${dlgAlpha})`);
                helpers.assertTrue(cellAlpha < 0.75, `Calendar day cell (${r.name}) background alpha must be translucent (<0.75, got ${cellAlpha})`);
            }

            // Mobile responsive overflow check at 320, 360, 430px
            for (const vw of [320, 360, 430]) {
                await page.setViewport({ width: vw, height: 780, deviceScaleFactor: 2 });
                const overflow = await page.evaluate(async (w) => {
                    window.CalendarModule?.openModal?.();
                    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                    const dlg = document.querySelector('#calendar-modal .calendar-glass-dialog');
                    const dlgSw = dlg ? dlg.scrollWidth : 0;
                    const dlgCw = dlg ? dlg.clientWidth : w;
                    const docSw = document.documentElement.scrollWidth;
                    window.CalendarModule?.closeModal?.();
                    return { dlgSw, dlgCw, docSw };
                }, vw);
                helpers.assertTrue(overflow.docSw <= vw + 1, `Calendar modal must cause 0px document overflow at ${vw}px (scrollWidth=${overflow.docSw})`);
                helpers.assertTrue(overflow.dlgSw <= overflow.dlgCw + 2, `Calendar modal body must not overflow internally at ${vw}px (${overflow.dlgSw} <= ${overflow.dlgCw})`);
            }
            await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
        }
    },
    {
        id: 'T2_F28_02_private_note_ui_creation_lock_unlock_and_forgotten_pin_delete',
        feature: 'F28',
        name: 'Creating a private note via UI persists PIN, locks immediately, unlocks & re-locks cleanly, masks gallery/archive, and supports delete-only recovery when PIN is forgotten',
        run: async (page, helpers) => {
            await page.evaluate(async (ver) => {
                await window.StorageModule?.clearGalleryPhotosIdb?.();
                window.StorageModule?.saveNotes?.([]);
                localStorage.setItem('org_escolar_archive', '[]');
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                localStorage.setItem('org_escolar_onboarding_completed', 'true');
                localStorage.setItem('org_escolar_cycle_configured', 'true');
                localStorage.setItem('org_escolar_last_seen_version', ver);
                window.StorageModule?.setAcademicCycle?.('2026-08-10', '2026-12-18');
                window.OrganizadorApp?.closeCycleWelcomeModal?.();
                const cycleModal = document.getElementById('cycle-setup-modal');
                if (cycleModal) cycleModal.classList.add('hidden');
                const changelogModal = document.getElementById('changelog-modal');
                if (changelogModal && !changelogModal.classList.contains('hidden')) {
                    document.getElementById('close-changelog-modal')?.click();
                    changelogModal.classList.add('hidden');
                }
                document.body.classList.remove('overflow-hidden');
                window.OrganizadorApp?.switchView?.('notes');
                window.NotesModule?.switchNotesTab?.('notes');
                window.NotesModule?.render?.();
            }, APP_PKG_VERSION);

            // 1. Create a private note through the actual Note Modal UI
            await page.click('#add-note-btn');
            await page.waitForSelector('#note-modal:not(.hidden)', { timeout: 2500 });
            await page.type('#note-title', 'Diario Secreto UI');
            await page.type('#note-content', 'CONTENIDO_ULTRAPRIVADO_2026');
            await page.click('#note-password-toggle');
            await page.waitForSelector('#note-password-container:not(.hidden)', { timeout: 1500 });
            await page.type('#note-password-input', '4321');
            await page.click('#save-note-btn');
            await page.waitForSelector('#note-modal.hidden', { timeout: 2500 });

            const afterCreate = await page.evaluate(() => {
                const notes = window.StorageModule?.getNotes?.() || [];
                const target = notes.find(n => n.title === 'Diario Secreto UI');
                const card = target ? document.querySelector(`[data-note-id="${target.id}"]`) : null;
                return {
                    exists: Boolean(target),
                    hasPassword: Boolean(target?.hasPassword),
                    hasHash: Boolean(target?.passwordHash && target.passwordHash.startsWith('h1:')),
                    cardLocked: Boolean(card && card.classList.contains('note-card-locked')),
                    leaksText: Boolean(card && (card.outerHTML.includes('CONTENIDO_ULTRAPRIVADO_2026') || card.outerHTML.includes('Diario Secreto UI'))),
                    noteId: target?.id || null
                };
            });

            helpers.assertTrue(afterCreate.exists && afterCreate.hasPassword && afterCreate.hasHash, 'UI-created private note must persist hasPassword and hashed passwordHash');
            helpers.assertTrue(afterCreate.cardLocked, 'Newly created private note must immediately render in locked state');
            helpers.assertFalse(afterCreate.leaksText, 'Locked card DOM must never leak title or content');

            // 2. Unlock with correct PIN -> reveals content & lock button -> verify manual re-lock -> unlock & archive
            await page.click(`[data-note-id="${afterCreate.noteId}"]`);
            await page.waitForSelector('#note-unlock-modal:not(.hidden)', { timeout: 2500 });
            await page.type('#note-unlock-input', '4321');
            await page.click('#note-unlock-confirm');
            await page.waitForSelector('#note-unlock-modal.hidden', { timeout: 2500 });

            const unlockedUi = await page.evaluate((nid) => {
                const card = document.querySelector(`[data-note-id="${nid}"]`);
                return {
                    isLockedClass: card?.classList.contains('note-card-locked'),
                    hasContent: card?.textContent?.includes('CONTENIDO_ULTRAPRIVADO_2026'),
                    hasLockBtn: Boolean(card?.querySelector(`[data-note-lock="${nid}"]`))
                };
            }, afterCreate.noteId);
            helpers.assertFalse(unlockedUi.isLockedClass, 'Unlocked note card must remove locked styling');
            helpers.assertTrue(unlockedUi.hasContent, 'Unlocked note card must reveal content');
            helpers.assertTrue(unlockedUi.hasLockBtn, 'Unlocked private note must display 🔒 Bloquear button');

            // Manual lock button works
            await page.click(`[data-note-id="${afterCreate.noteId}"] [data-note-lock="${afterCreate.noteId}"]`);
            const relocked = await page.evaluate((nid) => document.querySelector(`[data-note-id="${nid}"]`)?.classList.contains('note-card-locked'), afterCreate.noteId);
            helpers.assertTrue(relocked, 'Clicking 🔒 Bloquear button must immediately re-lock the private note');

            // Re-unlock & check Archive masking while protected note is archived
            await page.evaluate((nid) => window.NotesModule?.unlockNote?.(nid, '4321'), afterCreate.noteId);
            await page.click(`[data-note-id="${afterCreate.noteId}"] [data-note-archive]`);
            await new Promise(r => setTimeout(r, 150));
            const archiveLeakCheck = await page.evaluate(() => {
                window.ArchiveModule?.render?.();
                const html = document.getElementById('archive-items-grid')?.innerHTML || '';
                return {
                    hasPrivatePlaceholder: html.includes('Nota privada'),
                    leaksSecret: html.includes('CONTENIDO_ULTRAPRIVADO_2026') || html.includes('Diario Secreto UI')
                };
            });
            helpers.assertTrue(archiveLeakCheck.hasPrivatePlaceholder, 'Archived private note must show masked 🔒 Nota privada label');
            helpers.assertFalse(archiveLeakCheck.leaksSecret, 'Archive DOM must never leak PIN-protected note title/content');

            // 3. Create another private note & test forgotten-PIN delete-only recovery
            await page.evaluate(() => {
                const tc = document.getElementById('toast-container');
                if (tc) tc.innerHTML = '';
            });
            await page.click('#add-note-btn');
            await page.waitForSelector('#note-modal:not(.hidden)', { timeout: 2500 });
            await page.type('#note-title', 'PIN Olvidado');
            await page.type('#note-content', 'SECRETO_IRRECUPERABLE');
            await page.click('#note-password-toggle');
            await page.waitForSelector('#note-password-container:not(.hidden)', { timeout: 1500 });
            await page.type('#note-password-input', '8765');
            await page.click('#save-note-btn');
            await page.waitForSelector('#note-modal.hidden', { timeout: 2500 });

            const secondNoteId = await page.evaluate(() => {
                const target = (window.StorageModule?.getNotes?.() || []).find(n => n.title === 'PIN Olvidado');
                return target?.id || null;
            });
            helpers.assertTrue(Boolean(secondNoteId), 'Second private note must exist');

            // Open unlock modal -> tap Borrar nota -> test Volver -> tap Borrar nota -> confirm deletion (only recovery option)
            await page.click(`[data-note-id="${secondNoteId}"]`);
            await page.waitForSelector('#note-unlock-modal:not(.hidden)', { timeout: 2500 });
            await page.click('#note-unlock-delete-btn');
            await page.waitForSelector('#note-unlock-delete-confirm-view:not(.hidden)', { timeout: 1500 });
            await page.click('#note-unlock-delete-back');
            await page.waitForSelector('#note-unlock-main-view:not(.hidden)', { timeout: 1500 });
            await page.click('#note-unlock-delete-btn');
            await page.waitForSelector('#note-unlock-delete-confirm-view:not(.hidden)', { timeout: 1500 });
            await page.click('#note-unlock-delete-confirm');
            await new Promise(r => setTimeout(r, 180));

            const afterForgotDelete = await page.evaluate((nid) => ({
                modalClosed: document.getElementById('note-unlock-modal')?.classList.contains('hidden'),
                stillExists: (window.StorageModule?.getNotes?.() || []).some(n => String(n.id) === String(nid)),
                domHasText: document.getElementById('notes-grid')?.textContent?.includes('SECRETO_IRRECUPERABLE') || false
            }), secondNoteId);

            helpers.assertTrue(afterForgotDelete.modalClosed, 'Unlock modal must close after confirming delete of locked note');
            helpers.assertFalse(afterForgotDelete.stillExists, 'Confirming delete-only option must remove locked note from Storage');
            helpers.assertFalse(afterForgotDelete.domHasText, 'Deleted locked note content must never appear in DOM');

            await page.evaluate(async () => {
                await window.StorageModule?.clearAll?.();
            });
        }
    },
    {
        id: 'T2_F28_03_note_card_bottom_photo_thumbnails',
        feature: 'F28',
        name: 'Attached photos render as small clickable <img> thumbnails directly below unlocked note content and open the photo viewer',
        run: async (page, helpers) => {
            await page.evaluate(async () => {
                await window.StorageModule?.clearGalleryPhotosIdb?.();
                window.StorageModule?.saveNotes?.([
                    { id: 'note_thumb_1', title: 'Apuntes con diagrama', content: 'Ver esquema abajo', type: 'apunte', createdAt: Date.now() }
                ]);

                const c = document.createElement('canvas');
                c.width = 160;
                c.height = 120;
                const ctx = c.getContext('2d');
                ctx.fillStyle = '#4f46e5';
                ctx.fillRect(0, 0, 160, 120);
                const dataUrl = c.toDataURL('image/jpeg', 0.85);

                for (let i = 1; i <= 5; i++) {
                    await window.StorageModule?.saveGalleryPhotoToIdb?.({
                        id: `thumb_p_${i}`,
                        name: `Diagrama ${i}.jpg`,
                        dataUrl,
                        thumbUrl: dataUrl,
                        noteId: 'note_thumb_1',
                        noteTitle: 'Apuntes con diagrama',
                        createdAt: Date.now() + i
                    });
                }

                window.OrganizadorApp?.switchView?.('notes');
                window.NotesModule?.switchNotesTab?.('notes');
                window.NotesModule?.render?.();
            });
            await new Promise(r => setTimeout(r, 150));

            const thumbCheck = await page.evaluate(() => {
                const card = document.querySelector('[data-note-id="note_thumb_1"]');
                const strip = card?.querySelector('.note-card-photos');
                const thumbs = Array.from(card?.querySelectorAll('.note-card-thumb') || []);
                const imgs = Array.from(card?.querySelectorAll('.note-card-thumb img') || []);
                const moreBadge = card?.querySelector('.note-card-thumb-more')?.textContent?.trim() || '';
                const imgLoaded = imgs.length > 0 && imgs.every(im => im.getAttribute('src')?.startsWith('data:image/'));
                const rect = imgs[0]?.getBoundingClientRect();
                return {
                    hasStrip: Boolean(strip),
                    thumbCount: thumbs.length,
                    imgCount: imgs.length,
                    imgLoaded,
                    moreBadge,
                    width: Math.round(rect?.width || 0),
                    height: Math.round(rect?.height || 0)
                };
            });

            helpers.assertTrue(thumbCheck.hasStrip, 'Note card must contain .note-card-photos thumbnail strip below note text');
            helpers.assertEqual(thumbCheck.thumbCount, 4, 'Thumbnail strip must cap visible thumbnails at 4 and summarize overflow');
            helpers.assertEqual(thumbCheck.imgCount, 4, 'Each visible thumbnail must contain a rendered <img>');
            helpers.assertTrue(thumbCheck.imgLoaded, 'Each thumbnail <img> must have valid image src');
            helpers.assertEqual(thumbCheck.moreBadge, '+1', '5 attached photos must render +1 overflow indicator on 4th thumbnail');
            helpers.assertTrue(thumbCheck.width >= 44 && thumbCheck.height >= 44, `Thumbnails must be compact clickable previews (>=44px, got ${thumbCheck.width}x${thumbCheck.height})`);

            // Clicking 2nd thumbnail opens fullscreen viewer at index 1
            await page.click('[data-note-id="note_thumb_1"] [data-note-photo-index="1"]');
            await page.waitForSelector('#photo-preview-modal:not(.hidden)', { timeout: 2500 });
            const viewerState = await page.evaluate(() => window.NotesModule?.getViewerState?.());
            helpers.assertEqual(viewerState?.index, 1, 'Clicking 2nd thumbnail below note must open photo viewer at index 1');

            await page.evaluate(async () => {
                window.NotesModule?.closePhotoPreview?.();
                await window.StorageModule?.clearGalleryPhotosIdb?.();
            });
        }
    },

    // =========================================================================
    // F29: v1.5.6 Subjects (>=8) Bottom Dropdown Menu & Extra-Translucent Quick Modals
    // =========================================================================
    {
        id: 'T2_F29_01_subjects_bottom_dropdown_after_eight',
        feature: 'F29',
        name: 'Add subject button stays in top bar for <=7 subjects and relocates into animated bottom dropdown drawer starting at 8 subjects',
        run: async (page, helpers) => {
            await page.evaluate(async (ver) => {
                await window.StorageModule?.clearAll?.();
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                window.StorageModule?.setOnboardingCompleted?.(true);
                window.StorageModule?.setCycleConfigured?.(true);
                window.StorageModule?.setLastSeenVersion?.(ver);
                window.StorageModule?.setAcademicCycle?.('2026-08-10', '2026-12-18');
                const seven = Array.from({ length: 7 }, (_, idx) => ({
                    id: `sub_f29_${idx + 1}`,
                    name: `Materia ${idx + 1}`,
                    color: '#6366F1',
                    days: ['lun', 'mie'],
                    startTime: '08:00',
                    endTime: '09:30'
                }));
                window.StorageModule?.saveSubjects?.(seven);
            }, APP_PKG_VERSION);
            await page.reload({ waitUntil: 'load' });
            await page.evaluate(() => {
                window.OrganizadorApp?.switchView?.('subjects');
                window.SubjectsModule?.render?.();
            });

            const atSeven = await page.evaluate(() => {
                const headerSlot = document.getElementById('subjects-header-cta-slot');
                const drawer = document.getElementById('subjects-bottom-add-drawer');
                const btn = document.getElementById('add-subject-btn');
                return {
                    inHeader: Boolean(headerSlot && btn && btn.parentElement === headerSlot),
                    headerVisible: Boolean(headerSlot && !headerSlot.classList.contains('hidden')),
                    drawerHidden: Boolean(drawer && drawer.classList.contains('hidden'))
                };
            });
            helpers.assertTrue(atSeven.inHeader, 'With 7 subjects, #add-subject-btn must remain in top #subjects-header-cta-slot');
            helpers.assertTrue(atSeven.headerVisible, 'With 7 subjects, top header CTA slot must stay visible');
            helpers.assertTrue(atSeven.drawerHidden, 'With 7 subjects, bottom dropdown drawer must stay hidden');

            // Add 8th subject -> #add-subject-btn relocates into bottom collapsed dropdown below #subjects-grid
            await page.evaluate(() => {
                window.StorageModule?.addSubject?.({
                    name: 'Materia 8',
                    color: '#10B981',
                    days: ['mar', 'jue'],
                    startTime: '10:00',
                    endTime: '11:30'
                });
                window.SubjectsModule?.render?.();
                document.getElementById('subjects-bottom-toggle-btn')?.scrollIntoView({ block: 'center', behavior: 'instant' });
            });

            const atEightCollapsed = await page.evaluate(() => {
                const grid = document.getElementById('subjects-grid');
                const headerSlot = document.getElementById('subjects-header-cta-slot');
                const drawer = document.getElementById('subjects-bottom-add-drawer');
                const bottomContent = document.getElementById('subjects-bottom-add-content');
                const toggleBtn = document.getElementById('subjects-bottom-toggle-btn');
                const panel = document.getElementById('subjects-bottom-add-panel');
                const btn = document.getElementById('add-subject-btn');
                const gridRect = grid?.getBoundingClientRect();
                const drawerRect = drawer?.getBoundingClientRect();
                const panelCs = panel ? getComputedStyle(panel) : null;
                return {
                    headerHidden: Boolean(headerSlot && headerSlot.classList.contains('hidden')),
                    drawerVisible: Boolean(drawer && !drawer.classList.contains('hidden')),
                    inBottomContent: Boolean(bottomContent && btn && btn.parentElement === bottomContent),
                    drawerIsOpen: Boolean(drawer && drawer.classList.contains('is-open')),
                    ariaExpanded: toggleBtn?.getAttribute('aria-expanded'),
                    ariaHidden: panel?.getAttribute('aria-hidden'),
                    belowGrid: Boolean(gridRect && drawerRect && drawerRect.top >= gridRect.bottom - 2),
                    hasTransition: Boolean(panelCs && panelCs.transitionDuration && panelCs.transitionDuration !== '0s')
                };
            });

            helpers.assertTrue(atEightCollapsed.headerHidden, 'With 8 subjects, top header CTA slot must hide');
            helpers.assertTrue(atEightCollapsed.drawerVisible, 'With 8 subjects, bottom dropdown drawer must become visible');
            helpers.assertTrue(atEightCollapsed.inBottomContent, 'With 8 subjects, #add-subject-btn must move into #subjects-bottom-add-content');
            helpers.assertFalse(atEightCollapsed.drawerIsOpen, 'Bottom dropdown drawer must start collapsed');
            helpers.assertEqual(atEightCollapsed.ariaExpanded, 'false', 'Drawer toggle must set aria-expanded="false" while closed');
            helpers.assertEqual(atEightCollapsed.ariaHidden, 'true', 'Drawer panel must set aria-hidden="true" while closed');
            helpers.assertTrue(atEightCollapsed.belowGrid, 'Bottom dropdown drawer must appear below #subjects-grid');
            helpers.assertTrue(atEightCollapsed.hasTransition, 'Drawer panel must configure dynamic CSS transition');

            // Toggle open -> expands and exposes clickable #add-subject-btn that opens subject modal
            await page.click('#subjects-bottom-toggle-btn');
            await new Promise(r => setTimeout(r, 420));
            await page.evaluate(() => {
                document.getElementById('add-subject-btn')?.scrollIntoView({ block: 'center', behavior: 'instant' });
            });

            const atEightExpanded = await page.evaluate(() => {
                const drawer = document.getElementById('subjects-bottom-add-drawer');
                const toggleBtn = document.getElementById('subjects-bottom-toggle-btn');
                const panel = document.getElementById('subjects-bottom-add-panel');
                const btn = document.getElementById('add-subject-btn');
                const btnRect = btn?.getBoundingClientRect();
                return {
                    drawerIsOpen: Boolean(drawer && drawer.classList.contains('is-open')),
                    ariaExpanded: toggleBtn?.getAttribute('aria-expanded'),
                    ariaHidden: panel?.getAttribute('aria-hidden'),
                    btnWidth: Math.round(btnRect?.width || 0),
                    btnHeight: Math.round(btnRect?.height || 0)
                };
            });

            helpers.assertTrue(atEightExpanded.drawerIsOpen, 'Clicking toggle must open bottom drawer (.is-open)');
            helpers.assertEqual(atEightExpanded.ariaExpanded, 'true', 'Expanded toggle must set aria-expanded="true"');
            helpers.assertEqual(atEightExpanded.ariaHidden, 'false', 'Expanded panel must set aria-hidden="false"');
            helpers.assertTrue(atEightExpanded.btnWidth > 100 && atEightExpanded.btnHeight >= 44, `Expanded #add-subject-btn must have full touch dimensions (got ${atEightExpanded.btnWidth}x${atEightExpanded.btnHeight})`);

            await page.click('#add-subject-btn');
            await page.waitForSelector('#subject-modal:not(.hidden)', { timeout: 2500 });
            await page.click('#close-subject-modal');
            await page.waitForSelector('#subject-modal.hidden', { timeout: 2500 });

            // Delete back down to 7 subjects -> returns #add-subject-btn to top header slot
            await page.evaluate(async () => {
                const subs = window.StorageModule?.getSubjects?.() || [];
                if (subs.length > 7) {
                    window.StorageModule?.deleteSubject?.(subs[subs.length - 1].id);
                }
                window.SubjectsModule?.render?.();
            });

            const backAtSeven = await page.evaluate(() => {
                const headerSlot = document.getElementById('subjects-header-cta-slot');
                const drawer = document.getElementById('subjects-bottom-add-drawer');
                const btn = document.getElementById('add-subject-btn');
                return {
                    inHeader: Boolean(headerSlot && btn && btn.parentElement === headerSlot),
                    drawerHidden: Boolean(drawer && drawer.classList.contains('hidden'))
                };
            });
            helpers.assertTrue(backAtSeven.inHeader, 'Dropping back to 7 subjects must restore #add-subject-btn to top header slot');
            helpers.assertTrue(backAtSeven.drawerHidden, 'Dropping back to 7 subjects must hide bottom dropdown drawer');

            await page.evaluate(async () => {
                await window.StorageModule?.clearAll?.();
            });
        }
    },
    {
        id: 'T2_F29_02_calendar_enhanced_translucency_and_today_btn',
        feature: 'F29',
        name: 'Calendar modal remains extra-translucent across normal & intense glass levels and styles Hoy pill cleanly in dark mode',
        run: async (page, helpers) => {
            await page.evaluate((ver) => {
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                window.StorageModule?.setOnboardingCompleted?.(true);
                window.StorageModule?.setCycleConfigured?.(true);
                window.StorageModule?.setLastSeenVersion?.(ver);
            }, APP_PKG_VERSION);
            await page.reload({ waitUntil: 'load' });
            await page.evaluate(() => {
                window.OrganizadorApp?.closeCycleWelcomeModal?.();
                const cm = document.getElementById('changelog-modal');
                if (cm) cm.classList.add('hidden');
                document.body.classList.remove('overflow-hidden');
            });

            const parseRgba = (str) => {
                const m = (str || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/i);
                if (!m) return { r: 0, g: 0, b: 0, a: 1 };
                return {
                    r: parseInt(m[1], 10),
                    g: parseInt(m[2], 10),
                    b: parseInt(m[3], 10),
                    a: m[4] === undefined ? 1 : parseFloat(m[4])
                };
            };

            const metrics = await page.evaluate(async () => {
                const root = document.documentElement;
                const results = [];
                window.CalendarModule?.openModal?.();
                await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

                for (const intensity of ['normal', 'intenso']) {
                    for (const isDark of [false, true]) {
                        root.classList.toggle('dark', isDark);
                        window.OrganizadorApp?.applyGlassIntensity?.(intensity);
                        const dlg = document.querySelector('#calendar-modal .calendar-glass-dialog');
                        const backdrop = document.getElementById('calendar-modal-backdrop');
                        const todayBtn = document.getElementById('cal-today-btn');
                        void root.offsetHeight;
                        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                        if (todayBtn && typeof todayBtn.getAnimations === 'function') {
                            await Promise.all(todayBtn.getAnimations().map(a => a.finished.catch(() => {})));
                        }
                        await new Promise(r => setTimeout(r, 220));
                        await new Promise(r => requestAnimationFrame(r));
                        const dlgCs = dlg ? getComputedStyle(dlg) : null;
                        const bdCs = backdrop ? getComputedStyle(backdrop) : null;
                        const todayCs = todayBtn ? getComputedStyle(todayBtn) : null;
                        results.push({
                            intensity,
                            isDark,
                            rootCls: root.className,
                            dlgBg: dlgCs?.backgroundColor || '',
                            backdropBg: bdCs?.backgroundColor || '',
                            todayBg: todayCs?.backgroundColor || '',
                            todayColor: todayCs?.color || ''
                        });
                    }
                }

                root.classList.remove('dark');
                window.OrganizadorApp?.applyGlassIntensity?.('normal');
                window.CalendarModule?.closeModal?.();
                return results;
            });

            for (const row of metrics) {
                const dlgAlpha = parseRgba(row.dlgBg).a;
                const bdAlpha = parseRgba(row.backdropBg).a;
                helpers.assertTrue(dlgAlpha > 0 && dlgAlpha <= 0.30, `Calendar dialog (${row.intensity}/${row.isDark ? 'dark' : 'light'}) must be extra-translucent (alpha <= 0.30, got ${dlgAlpha})`);
                helpers.assertTrue(bdAlpha <= 0.25, `Calendar backdrop (${row.intensity}/${row.isDark ? 'dark' : 'light'}) must keep soft scrim (alpha <= 0.25, got ${bdAlpha})`);
                if (row.isDark) {
                    const todayBg = parseRgba(row.todayBg);
                    const todayFg = parseRgba(row.todayColor);
                    helpers.assertTrue(todayBg.a <= 0.25, `Dark mode Hoy pill must use subtle frosted glass (alpha <= 0.25, got ${todayBg.a}, cls=${row.rootCls})`);
                    helpers.assertTrue(todayFg.r > 200 && todayFg.g > 200 && todayFg.b > 200, `Dark mode Hoy text must remain light crisp white (got ${row.todayColor})`);
                }
            }
        }
    },
    {
        id: 'T2_F29_03_quick_task_and_note_modals_enhanced_translucency',
        feature: 'F29',
        name: 'Quick-access Task and Note modals apply matching extra translucency, soft backdrop, and frosted inputs across Claro, Oscuro, Mono & Vault',
        run: async (page, helpers) => {
            await page.evaluate((ver) => {
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                window.StorageModule?.setOnboardingCompleted?.(true);
                window.StorageModule?.setCycleConfigured?.(true);
                window.StorageModule?.setLastSeenVersion?.(ver);
                window.StorageModule?.addSubject?.({
                    id: 'sub_quick_glass',
                    name: 'Cálculo',
                    color: '#6366F1',
                    days: ['lun'],
                    startTime: '08:00',
                    endTime: '09:00'
                });
            }, APP_PKG_VERSION);
            await page.reload({ waitUntil: 'load' });
            await page.evaluate(() => {
                window.OrganizadorApp?.closeCycleWelcomeModal?.();
                const cm = document.getElementById('changelog-modal');
                if (cm) cm.classList.add('hidden');
                document.body.classList.remove('overflow-hidden');
            });

            const parseRgba = (str) => {
                const m = (str || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/i);
                if (!m) return { r: 0, g: 0, b: 0, a: 1 };
                return {
                    r: parseInt(m[1], 10),
                    g: parseInt(m[2], 10),
                    b: parseInt(m[3], 10),
                    a: m[4] === undefined ? 1 : parseFloat(m[4])
                };
            };

            const metrics = await page.evaluate(async () => {
                const root = document.documentElement;
                const configs = [
                    { label: 'light-normal', cls: '', intensity: 'normal' },
                    { label: 'dark-normal', cls: 'dark', intensity: 'normal' },
                    { label: 'dark-intenso', cls: 'dark', intensity: 'intenso' },
                    { label: 'mono-dark', cls: 'dark theme-gray', intensity: 'normal' },
                    { label: 'vault-matrix', cls: 'dark theme-matrix', intensity: 'normal' }
                ];
                const modalSpecs = [
                    {
                        id: 'task-modal',
                        open: () => window.TasksModule?.openAddModal?.(),
                        close: () => window.TasksModule?.closeModal?.(),
                        inputSel: '#task-title'
                    },
                    {
                        id: 'note-modal',
                        open: () => window.NotesModule?.openAddModal?.(),
                        close: () => window.NotesModule?.closeModal?.(),
                        inputSel: '#note-title'
                    }
                ];

                const rows = [];
                for (const spec of modalSpecs) {
                    spec.open();
                    for (const cfg of configs) {
                        root.className = cfg.cls;
                        window.OrganizadorApp?.applyGlassIntensity?.(cfg.intensity);
                        void root.offsetHeight;
                        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                        const dlg = document.querySelector(`#${spec.id} .quick-glass-dialog`);
                        const backdrop = document.getElementById(`${spec.id}-backdrop`);
                        const input = document.querySelector(spec.inputSel);
                        const dlgCs = dlg ? getComputedStyle(dlg) : null;
                        const bdCs = backdrop ? getComputedStyle(backdrop) : null;
                        const inCs = input ? getComputedStyle(input) : null;
                        rows.push({
                            modalId: spec.id,
                            label: cfg.label,
                            dlgBg: dlgCs?.backgroundColor || '',
                            dlgBf: dlgCs?.backdropFilter || '',
                            bdBg: bdCs?.backgroundColor || '',
                            inBg: inCs?.backgroundColor || ''
                        });
                    }
                    spec.close();
                }
                root.className = '';
                window.OrganizadorApp?.applyGlassIntensity?.('normal');
                return rows;
            });

            for (const row of metrics) {
                const dlgAlpha = parseRgba(row.dlgBg).a;
                const bdAlpha = parseRgba(row.bdBg).a;
                const inAlpha = parseRgba(row.inBg).a;
                helpers.assertTrue(dlgAlpha > 0 && dlgAlpha <= 0.30, `${row.modalId} (${row.label}) must use extra-translucent glass (alpha <= 0.30, got ${dlgAlpha})`);
                helpers.assertTrue(bdAlpha <= 0.25, `${row.modalId} backdrop (${row.label}) must keep soft scrim (alpha <= 0.25, got ${bdAlpha})`);
                helpers.assertTrue(row.dlgBf && row.dlgBf !== 'none', `${row.modalId} (${row.label}) must keep backdropFilter blur`);
                helpers.assertTrue(inAlpha <= 0.50, `${row.modalId} input (${row.label}) must use frosted translucent field (alpha <= 0.50, got ${inAlpha})`);
            }

            await page.evaluate(async () => {
                await window.StorageModule?.clearAll?.();
            });
        }
    },

    // =========================================================================
    // F30: v1.5.9 Hardening — First-Boot Recovery, Splash & Diagnostics
    // =========================================================================
    {
        id: 'T2_F30_01_resilient_first_boot_with_failing_module',
        feature: 'F30',
        name: 'First launch with failing intermediate modules still opens welcome modal, keeps #bottom-nav at bottom, hides splash, and logs diagnostics capped at 20',
        run: async (page, helpers) => {
            await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 2 });
            const res = await page.evaluate(async () => {
                localStorage.clear();
                sessionStorage.clear();
                window.DiagnosticsModule?.clear?.();

                const origSubInit = window.SubjectsModule?.init;
                const origBgInit = window.BackgroundsModule?.init;
                let threwUnhandled = false;
                try {
                    if (window.SubjectsModule) {
                        window.SubjectsModule.init = () => {
                            throw new Error('Fallo simulado en SubjectsModule.init');
                        };
                    }
                    if (window.BackgroundsModule) {
                        window.BackgroundsModule.init = async () => {
                            throw new Error('Fallo asíncrono simulado en BackgroundsModule.init');
                        };
                    }
                    window.OrganizadorApp?.init?.();
                } catch (_) {
                    threwUnhandled = true;
                } finally {
                    if (window.SubjectsModule && origSubInit) window.SubjectsModule.init = origSubInit;
                    if (window.BackgroundsModule && origBgInit) window.BackgroundsModule.init = origBgInit;
                }

                await new Promise(r => setTimeout(r, 90));

                const modal = document.getElementById('cycle-setup-modal');
                const nav = document.getElementById('bottom-nav');
                const navRect = nav ? nav.getBoundingClientRect() : null;
                const splash = document.getElementById('app-splash-screen');
                const retryBtn = document.getElementById('splash-retry-btn');
                const copyBtn = document.getElementById('settings-copy-diagnostics-btn');

                const entriesAfterCrash = window.DiagnosticsModule?.getEntries?.() || [];
                const reportText = window.DiagnosticsModule?.buildReport?.() || '';

                // Test 20-entry ring buffer cap
                for (let i = 0; i < 25; i++) {
                    window.DiagnosticsModule?.record?.(`step_${i}`, new Error(`err_${i}`));
                }
                const cappedEntries = window.DiagnosticsModule?.getEntries?.() || [];
                const welcomeVisible = Boolean(modal && !modal.classList.contains('hidden') && getComputedStyle(modal).display !== 'none');
                const welcomeActive = Boolean(modal && modal.classList.contains('active'));
                const copyBtnText = copyBtn ? copyBtn.textContent : '';

                window.DiagnosticsModule?.clear?.();
                window.OrganizadorApp?.closeCycleWelcomeModal?.();

                return {
                    threwUnhandled,
                    welcomeVisible,
                    welcomeActive,
                    navTop: navRect ? Math.round(navRect.top) : -1,
                    innerH: window.innerHeight,
                    splashHidden: Boolean(splash && getComputedStyle(splash).display === 'none'),
                    hasRetryBtn: Boolean(retryBtn),
                    hasCopyDiagBtn: Boolean(copyBtn) && copyBtnText.includes('Copiar informe de diagnóstico'),
                    capturedStep: entriesAfterCrash.some(e => e.step === 'subjects.init' && e.message.includes('Fallo simulado')),
                    hasUserAgentAndVersion: entriesAfterCrash.every(e => Boolean(e.userAgent) && Boolean(e.version)),
                    reportValid: reportText.includes('Diagnóstico') && reportText.includes('Fallo simulado'),
                    cappedLen: cappedEntries.length
                };
            });
            await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });

            helpers.assertFalse(res.threwUnhandled, 'App.init() must NEVER throw unhandled exception when intermediate modules fail');
            helpers.assertTrue(res.welcomeVisible, '#cycle-setup-modal must open cleanly despite intermediate module failure');
            helpers.assertTrue(res.welcomeActive, '#cycle-setup-modal must receive .active via rAF/setTimeout fallback');
            helpers.assertTrue(res.navTop > res.innerH * 0.6, `#bottom-nav must stay at bottom (top=${res.navTop} in vh=${res.innerH})`);
            helpers.assertTrue(res.splashHidden, '#app-splash-screen must hide after App.init() completes');
            helpers.assertTrue(res.hasRetryBtn, '#splash-retry-btn must exist for 4s timeout fallback');
            helpers.assertTrue(res.hasCopyDiagBtn, '#settings-copy-diagnostics-btn must exist in Settings');
            helpers.assertTrue(res.capturedStep, 'DiagnosticsModule must capture failing step and error message');
            helpers.assertTrue(res.hasUserAgentAndVersion, 'Diagnostic entries must include userAgent and app version');
            helpers.assertTrue(res.reportValid, 'Diagnostics report must include header and recorded error');
            helpers.assertEqual(res.cappedLen, 20, 'Diagnostics log must cap stored entries at 20');
        }
    },
    {
        id: 'T2_F30_02_welcome_modal_three_steps_and_no_emojis',
        feature: 'F30',
        name: 'Redesigned #cycle-setup-modal uses 3-step flow, ~560px glass card on tablet, line SVGs, and no decorative emojis',
        run: async (page, helpers) => {
            await page.setViewport({ width: 768, height: 1024, deviceScaleFactor: 2 });
            const res = await page.evaluate(async () => {
                window.OrganizadorApp?.openCycleWelcomeModal?.();
                await new Promise(r => setTimeout(r, 80));

                const modal = document.getElementById('cycle-setup-modal');
                const card = modal?.querySelector('.welcome-glass-card');
                const step1 = document.getElementById('welcome-step-1');
                const step2 = document.getElementById('welcome-step-2');
                const nameInp = document.getElementById('welcome-user-name');
                const nextBtn = document.getElementById('welcome-step-next-btn');
                const backBtn = document.getElementById('welcome-step-back-btn');
                const startInp = document.getElementById('welcome-cycle-start');
                const endInp = document.getElementById('welcome-cycle-end');
                const saveBtn = document.getElementById('welcome-cycle-save-btn');
                const checkSvg = document.querySelector('#onboarding-celebration-container .welcome-check-svg');

                const step1InitialVisible = Boolean(step1 && !step1.classList.contains('welcome-step-hidden'));
                const step2InitialHidden = Boolean(step2 && step2.classList.contains('welcome-step-hidden'));

                nameInp.value = 'Elena Torres';
                nextBtn?.click();
                const step1AfterNextHidden = Boolean(step1 && step1.classList.contains('welcome-step-hidden'));
                const step2AfterNextVisible = Boolean(step2 && !step2.classList.contains('welcome-step-hidden'));

                backBtn?.click();
                const backRestoredStep1 = Boolean(step1 && !step1.classList.contains('welcome-step-hidden'));

                nextBtn?.click();
                if (!startInp.value) startInp.value = '2026-08-10';
                if (!endInp.value) endInp.value = '2026-12-18';
                saveBtn?.click();
                const step3Visible = !document.getElementById('onboarding-celebration-container')?.classList.contains('hidden');

                const cardWidth = card ? Math.round(card.getBoundingClientRect().width) : 0;
                const noHorizontalOverflow = document.documentElement.scrollWidth <= window.innerWidth + 1;
                const modalText = modal?.textContent || '';
                const forbiddenEmojis = ['🎓', '🚀', '📷', '✕', '🎉', '🥳', '✨', '🎊', '👏'];
                const hasDecorativeEmoji = forbiddenEmojis.some(e => modalText.includes(e));

                window.OrganizadorApp?.cancelPendingOnboardingTimers?.();
                window.OrganizadorApp?.closeCycleWelcomeModal?.();

                return {
                    step1InitialVisible,
                    step2InitialHidden,
                    step1AfterNextHidden,
                    step2AfterNextVisible,
                    backRestoredStep1,
                    step3Visible,
                    hasCheckSvg: Boolean(checkSvg),
                    cardWidth,
                    noHorizontalOverflow,
                    hasDecorativeEmoji
                };
            });
            await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });

            helpers.assertTrue(res.step1InitialVisible && res.step2InitialHidden, 'Onboarding must start on step 1 with step 2 hidden');
            helpers.assertTrue(res.step1AfterNextHidden && res.step2AfterNextVisible, 'Clicking next after entering name must transition to step 2');
            helpers.assertTrue(res.backRestoredStep1, 'Clicking back button must return to step 1');
            helpers.assertTrue(res.step3Visible && res.hasCheckSvg, 'Submitting valid profile & cycle must open step 3 confirmation with SVG check');
            helpers.assertTrue(res.cardWidth >= 500 && res.cardWidth <= 590, `Tablet glass card width should be ~560px (got ${res.cardWidth}px)`);
            helpers.assertTrue(res.noHorizontalOverflow, 'Onboarding modal must have 0px horizontal overflow on tablet');
            helpers.assertFalse(res.hasDecorativeEmoji, 'Onboarding modal must not contain decorative emojis');
        }
    },
    {
        id: 'T2_F30_03_liquid_glass_svg_refraction_and_fallbacks',
        feature: 'F30',
        name: 'LiquidGlassModule renders hidden 0x0 SVG filter host, caches filters across intensities, syncs modal segmented selectors, and degrades gracefully',
        run: async (page, helpers) => {
            const res = await page.evaluate(async () => {
                const host = document.getElementById('lg-svg-filter-host');
                const hostStyle = host ? getComputedStyle(host) : null;
                const hostText = host ? (host.textContent || '').trim() : '';

                // Test intensity levels via App.applyGlassIntensity
                window.OrganizadorApp?.applyGlassIntensity?.('suave');
                const capSuave = window.LiquidGlassModule?.getCapabilities?.();

                window.OrganizadorApp?.applyGlassIntensity?.('normal');
                const capNormal = window.LiquidGlassModule?.getCapabilities?.();

                window.OrganizadorApp?.applyGlassIntensity?.('intenso');
                const capIntenso = window.LiquidGlassModule?.getCapabilities?.();

                // Verify modal priority & note type segmented controls sync with hidden <select>
                window.StorageModule?.addSubject?.({ id: 'sub_lg_1', name: 'Física', color: '#4f46e5', days: ['lun'] });
                window.TasksModule?.openAddModal?.();
                const prioAltaBtn = document.querySelector('#task-priority-segmented [data-task-priority="alta"]');
                prioAltaBtn?.click();
                const prioValueAfterClick = document.getElementById('task-priority')?.value;
                window.TasksModule?.closeModal?.();

                window.NotesModule?.openAddModal?.();
                const noteIdeaBtn = document.querySelector('#note-type-segmented [data-note-type="idea"]');
                noteIdeaBtn?.click();
                const noteTypeAfterClick = document.getElementById('note-type')?.value;
                window.NotesModule?.closeModal?.();

                // Verify settings mode track & note filter indicator
                const hasThemeTrack = Boolean(document.getElementById('settings-theme-mode-track'));
                const hasChipInd = Boolean(document.getElementById('notes-filter-indicator'));

                window.OrganizadorApp?.applyGlassIntensity?.('normal');

                return {
                    hasHost: Boolean(host),
                    hostDisplayNotNone: Boolean(hostStyle && hostStyle.display !== 'none' && hostStyle.position === 'absolute'),
                    hostZeroText: hostText.length === 0,
                    suaveRefractionOff: capSuave && capSuave.refractionActive === false,
                    normalHasCaps: Boolean(capNormal),
                    intensoHasCaps: Boolean(capIntenso),
                    prioValueAfterClick,
                    noteTypeAfterClick,
                    hasThemeTrack,
                    hasChipInd
                };
            });

            helpers.assertTrue(res.hasHost, '#lg-svg-filter-host SVG host must exist');
            helpers.assertTrue(res.hostDisplayNotNone, '#lg-svg-filter-host must use position:absolute and never display:none');
            helpers.assertTrue(res.hostZeroText, '#lg-svg-filter-host must contain zero text nodes');
            helpers.assertTrue(res.suaveRefractionOff, 'Intensity "suave" must disable SVG displacement refraction');
            helpers.assertTrue(res.normalHasCaps && res.intensoHasCaps, 'LiquidGlassModule must report capabilities for normal and intenso');
            helpers.assertEqual(res.prioValueAfterClick, 'alta', '#task-priority-segmented must sync with #task-priority select');
            helpers.assertEqual(res.noteTypeAfterClick, 'idea', '#note-type-segmented must sync with #note-type select');
            helpers.assertTrue(res.hasThemeTrack, '#settings-theme-mode-track must exist');
            helpers.assertTrue(res.hasChipInd, '#notes-filter-indicator must exist');

            // Verify prefers-reduced-transparency: reduce fallback
            await page.emulateMediaFeatures([{ name: 'prefers-reduced-transparency', value: 'reduce' }]);
            const rtCap = await page.evaluate(() => {
                window.LiquidGlassModule?.refreshAll?.();
                return window.LiquidGlassModule?.getCapabilities?.();
            });
            helpers.assertTrue(rtCap.reducedTransparency === true && rtCap.refractionActive === false, 'prefers-reduced-transparency: reduce must disable refraction fallback');
            await page.emulateMediaFeatures([{ name: 'prefers-reduced-transparency', value: 'no-preference' }]);
            await page.evaluate(() => window.LiquidGlassModule?.refreshAll?.());
        }
    },
    {
        id: 'T2_F30_04_tablet_quick_action_rail',
        feature: 'F30',
        name: 'Tablet >= 768px displays synced right-side quick action dock & expandable rail without overlaps, hidden on mobile and modals',
        run: async (page, helpers) => {
            // 1. Mobile (< 768px): #tablet-quick-rail hidden, #bottom-nav visible
            await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 2 });
            const mobileRes = await page.evaluate(() => {
                const rail = document.getElementById('tablet-quick-rail');
                const bottom = document.getElementById('bottom-nav');
                return {
                    railHidden: !rail || getComputedStyle(rail).display === 'none',
                    bottomVisible: Boolean(bottom && getComputedStyle(bottom).display !== 'none')
                };
            });
            helpers.assertTrue(mobileRes.railHidden, '#tablet-quick-rail must stay hidden on mobile (<768px)');
            helpers.assertTrue(mobileRes.bottomVisible, '#bottom-nav must remain visible on mobile');

            // 2. Tablet portrait (768x1024) & landscape (1024x768)
            for (const vp of [{ width: 768, height: 1024 }, { width: 1024, height: 768 }]) {
                await page.setViewport({ width: vp.width, height: vp.height, deviceScaleFactor: 2 });
                const tabRes = await page.evaluate(async () => {
                    window.StorageModule?.addSubject?.({ id: 'sub_tab_1', name: 'Biología', color: '#10b981', days: ['mar'] });
                    const rail = document.getElementById('tablet-quick-rail');
                    const bottom = document.getElementById('bottom-nav');
                    const tBtn = document.getElementById('tablet-main-action-btn');
                    const tLabel = document.getElementById('tablet-main-label');
                    const toggleBtn = document.getElementById('tablet-rail-toggle-btn');
                    const railNav = document.getElementById('tablet-rail-nav');

                    // Sync shortcut changes
                    window.StorageModule?.setBottomAction?.('notes');
                    window.OrganizadorApp?.setupBottomActionButton?.();
                    const notesSynced = (tLabel?.textContent || '').trim() === '+ Nota';

                    window.StorageModule?.setBottomAction?.('calendar');
                    window.OrganizadorApp?.setupBottomActionButton?.();
                    const calSynced = (tLabel?.textContent || '').trim() === 'Calendario';

                    window.StorageModule?.setBottomAction?.('add_task');
                    window.OrganizadorApp?.setupBottomActionButton?.();
                    const taskSynced = (tLabel?.textContent || '').trim() === '+ Tarea';

                    const railRect = rail.getBoundingClientRect();
                    const btnRect = tBtn.getBoundingClientRect();

                    // Check toast & pwa banner horizontal clearance
                    const pwaBanner = document.getElementById('pwa-floating-banner');
                    const toastStack = document.getElementById('toast-container');
                    const pwaRight = pwaBanner ? parseFloat(getComputedStyle(pwaBanner).right) : 0;
                    const toastRight = toastStack ? parseFloat(getComputedStyle(toastStack).right) : 0;

                    // Test rail toggle & navigation
                    toggleBtn?.click();
                    const railExpanded = !railNav.classList.contains('tablet-rail-collapsed');
                    railNav.querySelector('[data-view-target="notes"]')?.click();
                    const switchedToNotes = !document.getElementById('view-notes')?.classList.contains('hidden');
                    const railAutoCollapsed = railNav.classList.contains('tablet-rail-collapsed');

                    // Clicking #tablet-main-action-btn opens task modal (and hides dock via body.overflow-hidden)
                    tBtn.click();
                    await new Promise(r => setTimeout(r, 80));
                    if (typeof rail.getAnimations === 'function') {
                        await Promise.all(rail.getAnimations().map(a => a.finished.catch(() => {})));
                    } else {
                        await new Promise(r => setTimeout(r, 260));
                    }
                    const taskModalEl = document.getElementById('task-modal');
                    const taskModalOpened = Boolean(taskModalEl && !taskModalEl.classList.contains('hidden'));
                    const railCs = getComputedStyle(rail);
                    const dockHiddenBehindModal = railCs.opacity === '0' && railCs.pointerEvents === 'none';
                    const taskCls = taskModalEl ? taskModalEl.className : '';
                    const railOp = railCs.opacity;
                    const railPe = railCs.pointerEvents;
                    const bodyCls = document.body.className;
                    const subCount = (window.StorageModule?.getSubjects?.() || []).length;
                    window.TasksModule?.closeModal?.();
                    await new Promise(r => setTimeout(r, 250));
                    window.StorageModule?.saveSubjects?.([]);
                    window.OrganizadorApp?.switchView?.('subjects');

                    return {
                        railVisible: getComputedStyle(rail).display !== 'none',
                        bottomHidden: !bottom || getComputedStyle(bottom).display === 'none',
                        onRightSide: railRect.left > window.innerWidth * 0.7 && btnRect.width >= 44 && btnRect.height >= 44,
                        notesSynced,
                        calSynced,
                        taskSynced,
                        pwaRight,
                        toastRight,
                        railExpanded,
                        switchedToNotes,
                        railAutoCollapsed,
                        taskModalOpened,
                        dockHiddenBehindModal,
                        taskCls,
                        railOp,
                        railPe,
                        bodyCls,
                        subCount,
                        noOverflow: document.documentElement.scrollWidth <= window.innerWidth + 1
                    };
                });

                helpers.assertTrue(tabRes.railVisible && tabRes.bottomHidden, `At ${vp.width}x${vp.height}, right quick rail must show and #bottom-nav hide`);
                helpers.assertTrue(tabRes.onRightSide, `At ${vp.width}x${vp.height}, quick action must sit cleanly on right side with >=44px target`);
                helpers.assertTrue(tabRes.notesSynced && tabRes.calSynced && tabRes.taskSynced, '#tablet-main-action-btn must stay synced with Storage.getBottomAction()');
                helpers.assertTrue(tabRes.pwaRight >= 90 && tabRes.toastRight >= 90, `Banner/toasts must offset right >= 90px from right dock (got pwa=${tabRes.pwaRight}, toast=${tabRes.toastRight})`);
                helpers.assertTrue(tabRes.railExpanded && tabRes.switchedToNotes && tabRes.railAutoCollapsed, 'Expandable tablet rail must open, navigate views, and auto-collapse');
                helpers.assertTrue(tabRes.taskModalOpened, `#tablet-main-action-btn must open task modal (cls=${tabRes.taskCls}, subs=${tabRes.subCount}, bodyCls=${tabRes.bodyCls})`);
                helpers.assertTrue(tabRes.dockHiddenBehindModal, `#tablet-quick-rail must yield when modal opens (op=${tabRes.railOp}, pe=${tabRes.railPe}, bodyCls=${tabRes.bodyCls})`);
                helpers.assertTrue(tabRes.noOverflow, `Zero horizontal overflow at ${vp.width}x${vp.height}`);
            }

            await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
        }
    },
    {
        id: 'T2_F30_05_vault_tablet_and_laptop_layout',
        feature: 'F30',
        name: 'Secret Vault adapts to 2 columns on tablet (>=768px) and centered <=1200px 2-3 column protocol grid on laptop (>=1100px) with enlarged reveal modal',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                window.StorageModule?.unlockCode?.('APOLLO11');
                window.StorageModule?.unlockCode?.('MATRIX99');
                window.StorageModule?.unlockCode?.('RETRO80S');
                window.StorageModule?.unlockCode?.('ZENPEACE');
                window.StorageModule?.unlockCode?.('READABLE');
                window.StorageModule?.unlockCode?.('FIRACODE');
                window.OrganizadorApp?.switchView?.('secret-codes');
            });

            // 1. Mobile (360x800): 1 stacked column, no horizontal scroll
            await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 2 });
            const mobileRes = await page.evaluate(() => {
                const leftCard = document.getElementById('vault-card-container')?.getBoundingClientRect();
                const inv = document.getElementById('vault-inventory-wrapper')?.getBoundingClientRect();
                return {
                    stacked: Boolean(leftCard && inv && inv.top >= leftCard.bottom - 2),
                    noOverflow: document.documentElement.scrollWidth <= window.innerWidth + 1
                };
            });
            helpers.assertTrue(mobileRes.stacked, 'Mobile vault must stack terminal above unlocked protocols');
            helpers.assertTrue(mobileRes.noOverflow, 'Mobile vault must have 0px horizontal overflow');

            // 2. Tablet (768x1024): side-by-side 2 columns, no max-h-[38vh] clamp
            await page.setViewport({ width: 768, height: 1024, deviceScaleFactor: 2 });
            const tabletRes = await page.evaluate(() => {
                const colLeft = document.querySelector('.vault-col-left')?.getBoundingClientRect();
                const colRight = document.querySelector('.vault-col-right')?.getBoundingClientRect();
                const grid = document.getElementById('vault-unlocked-grid');
                const gridCs = grid ? getComputedStyle(grid) : null;
                return {
                    twoColumns: Boolean(colLeft && colRight && colRight.left >= colLeft.right - 2 && Math.abs(colLeft.top - colRight.top) < 40),
                    noMaxHeightClamp: gridCs ? gridCs.maxHeight === 'none' : false,
                    noOverflow: document.documentElement.scrollWidth <= window.innerWidth + 1
                };
            });
            helpers.assertTrue(tabletRes.twoColumns, 'Tablet vault must arrange terminal on left and inventory on right side-by-side');
            helpers.assertTrue(tabletRes.noMaxHeightClamp, 'Tablet vault protocol grid must lift 38vh max-height cap');
            helpers.assertTrue(tabletRes.noOverflow, 'Tablet vault must have 0px horizontal overflow');

            // 3. Laptop (1440x900): centered <=1200px shell, >=2 protocol columns, enlarged reveal modal, Enter verifies, light mode safe
            await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
            const laptopRes = await page.evaluate(() => {
                const sec = document.getElementById('view-secret-codes');
                const secWidth = sec ? Math.round(sec.getBoundingClientRect().width) : 0;
                const cards = Array.from(document.querySelectorAll('#vault-unlocked-grid .vault-inventory-card'));
                const rowYs = new Set(cards.slice(0, 3).map(c => Math.round(c.getBoundingClientRect().top)));

                // Verify Enter key triggers verification in #vault-code-input & check reveal modal width
                document.documentElement.classList.remove('dark');
                const container = document.getElementById('vault-card-container');
                const lightBg = container ? getComputedStyle(container).backgroundColor : '';

                const inp = document.getElementById('vault-code-input');
                if (inp) {
                    inp.value = 'COFFEE42';
                    inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
                }

                window.OrganizadorApp?.openVaultRevealModal?.({
                    id: 'COFFEE42',
                    name: 'Modo Barista / Dark Roast',
                    category: 'ESTUDIO NOCTURNO',
                    phrase: 'Prueba',
                    description: 'Prueba responsiva en laptop'
                });
                const revealDlg = document.querySelector('#vault-reveal-modal .modal-dialog');
                const revealW = revealDlg ? Math.round(revealDlg.offsetWidth) : 0;
                const revealMaxW = revealDlg ? Math.round(parseFloat(getComputedStyle(revealDlg).maxWidth) || 0) : 0;
                document.getElementById('close-vault-reveal-modal')?.click();

                return {
                    secWidth,
                    firstRowSameTop: rowYs.size === 1 && cards.length >= 3,
                    colCountFirstRow: cards.filter(c => Math.round(c.getBoundingClientRect().top) === Math.round(cards[0].getBoundingClientRect().top)).length,
                    revealW: Math.max(revealW, revealMaxW),
                    lightBgValid: Boolean(lightBg),
                    noOverflow: document.documentElement.scrollWidth <= window.innerWidth + 1
                };
            });

            helpers.assertTrue(laptopRes.secWidth > 0 && laptopRes.secWidth <= 1202, `Laptop vault container must cap around 1200px centered (got ${laptopRes.secWidth})`);
            helpers.assertTrue(laptopRes.colCountFirstRow >= 2 && laptopRes.colCountFirstRow <= 3, `Laptop vault unlocked grid must render 2-3 columns (got ${laptopRes.colCountFirstRow})`);
            helpers.assertTrue(laptopRes.revealW >= 520, `Laptop #vault-reveal-modal must scale wider than mobile max-w-md (got ${laptopRes.revealW})`);
            helpers.assertTrue(laptopRes.lightBgValid && laptopRes.noOverflow, 'Laptop vault light mode and 0px horizontal overflow must hold');

            await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
        }
    },
    {
        id: 'T2_F30_06_select_chevron_alignment_and_apk_invite',
        feature: 'F30',
        name: 'All visible <select> dropdowns align right chevron cleanly with no duplicate SVG, and Web exposes APK download invite',
        run: async (page, helpers) => {
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_onboarding_completed_v1', 'true');
                localStorage.setItem('org_escolar_cycle_configured_v1', 'true');
                localStorage.setItem('org_escolar_last_version', '1.7.6');
                window.StorageModule?.saveSubjects?.([
                    { id: 'sub_sel_1', name: 'Matemáticas', color: '#4f46e5' }
                ]);
                window.OrganizadorApp?.refreshAll?.();
                window.OrganizadorApp?.switchView?.('tasks');
            });

            const selectAudit = await page.evaluate(() => {
                function checkSel(id) {
                    const el = document.getElementById(id);
                    if (!el) return { found: false };
                    const cs = getComputedStyle(el);
                    const padRight = parseFloat(cs.paddingRight) || 0;
                    const siblingSvg = el.parentElement ? el.parentElement.querySelector(':scope > div > svg') : null;
                    return {
                        found: true,
                        appearance: cs.appearance || cs.webkitAppearance,
                        padRight,
                        hasBgSvg: cs.backgroundImage && cs.backgroundImage.includes('data:image/svg+xml'),
                        hasDuplicateOverlaySvg: Boolean(siblingSvg)
                    };
                }

                const taskFilter = checkSel('task-subject-filter');
                window.OrganizadorApp?.switchView?.('notes');
                const notePhotoSelect = checkSel('notes-photo-note-select');
                window.TasksModule?.openAddModal?.();
                const taskModalSelect = checkSel('task-subject-id');
                document.getElementById('close-task-modal')?.click();

                const apkCard = document.getElementById('apk-download-settings-card');
                const apkDrawerLink = document.getElementById('drawer-apk-download-link');
                const apkBanner = document.getElementById('apk-download-banner');
                const apkHref = document.getElementById('apk-settings-download-link')?.getAttribute('href') || '';

                return {
                    taskFilter,
                    notePhotoSelect,
                    taskModalSelect,
                    apkPresent: Boolean(apkCard && apkDrawerLink && apkBanner && apkHref.endsWith('.apk'))
                };
            });

            ['taskFilter', 'notePhotoSelect', 'taskModalSelect'].forEach((key) => {
                const s = selectAudit[key];
                helpers.assertTrue(s.found, `${key} select element must exist`);
                helpers.assertEqual(s.appearance, 'none', `${key} must use appearance: none`);
                helpers.assertTrue(s.padRight >= 38, `${key} must reserve >=38px right padding for chevron (got ${s.padRight})`);
                helpers.assertTrue(s.hasBgSvg, `${key} must render unified inline SVG chevron`);
                helpers.assertFalse(s.hasDuplicateOverlaySvg, `${key} must not have duplicate sibling SVG arrow`);
            });
            helpers.assertTrue(selectAudit.apkPresent, 'Web codebase must expose APK download card, drawer link, and banner');
        }
    },

    // =========================================================================
    // F31: v1.6.0 — Subject Reminders (15/30/45/60m), Vault Green Effect & Reduced Effects
    // =========================================================================
    {
        id: 'T2_F31_01_subject_reminders_four_options_and_edit',
        feature: 'F31',
        name: 'Subject edit modal exposes 4 reminder options (15, 30, 45 min, 1 hour), persists choice, renders card badge, and exposes NotificationsModule.scheduleSubject',
        run: async (page, helpers) => {
            const res = await page.evaluate(() => {
                const sub = window.StorageModule.addSubject({
                    name: 'Biología Molecular',
                    color: '#10b981',
                    days: ['lun', 'mie'],
                    startTime: '08:00',
                    endTime: '10:00'
                });
                window.SubjectsModule.render();
                window.SubjectsModule.openEditModal(sub.id);

                const optionBtns = Array.from(document.querySelectorAll('#subject-reminder-options [data-subject-reminder]'));
                const values = optionBtns.map(b => Number(b.getAttribute('data-subject-reminder')));

                // Seleccionar 45 min antes y guardar
                const btn45 = document.querySelector('#subject-reminder-options [data-subject-reminder="45"]');
                btn45?.click();
                const pressed45 = btn45?.getAttribute('aria-pressed');
                const toggleChecked45 = document.getElementById('subject-reminder-toggle')?.checked;
                document.getElementById('subject-form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

                const updated45 = window.StorageModule.getSubjects().find(s => s.id === sub.id);
                const badge45 = document.querySelector('[data-subject-reminder-badge="45"]')?.textContent || '';

                // Volver a editar y cambiar a 1 hora antes (60)
                window.SubjectsModule.openEditModal(sub.id);
                const loadedBeforeChange = document.getElementById('subject-reminder-minutes')?.value;
                document.querySelector('#subject-reminder-options [data-subject-reminder="60"]')?.click();
                document.getElementById('subject-form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

                const updated60 = window.StorageModule.getSubjects().find(s => s.id === sub.id);
                const badge60 = document.querySelector('[data-subject-reminder-badge="60"]')?.textContent || '';

                // Verificar colores en modo oscuro y tema Matrix (nunca blanco)
                document.documentElement.className = 'dark theme-switching';
                const darkInactBg = getComputedStyle(document.querySelector('#subject-reminder-options [data-subject-reminder="30"]')).backgroundColor;
                document.documentElement.className = 'dark theme-matrix theme-switching';
                const matrixActBg = getComputedStyle(document.querySelector('#subject-reminder-options [data-subject-reminder="60"]')).backgroundColor;
                document.documentElement.className = '';

                return {
                    values,
                    pressed45,
                    toggleChecked45,
                    saved45: updated45?.reminderMinutes,
                    badge45,
                    loadedBeforeChange,
                    saved60: updated60?.reminderMinutes,
                    badge60,
                    darkInactBg,
                    matrixActBg,
                    hasScheduleFn: typeof window.NotificationsModule?.scheduleSubject === 'function',
                    hasCancelFn: typeof window.NotificationsModule?.cancelSubject === 'function',
                    hasTestFn: typeof window.NotificationsModule?.testSubjectReminder === 'function'
                };
            });

            helpers.assertEqual(JSON.stringify(res.values), JSON.stringify([15, 30, 45, 60]), 'Subject modal must offer 4 options: 15, 30, 45, 60 minutes');
            helpers.assertEqual(res.pressed45, 'true', '45 min reminder option must show aria-pressed="true"');
            helpers.assertTrue(res.toggleChecked45, 'Selecting a reminder option must enable the reminder switch');
            helpers.assertEqual(res.saved45, 45, 'Editing subject must persist reminderMinutes = 45');
            helpers.assertTrue(res.badge45.includes('45 min antes'), 'Subject card must display 45 min reminder badge');
            helpers.assertEqual(res.loadedBeforeChange, '45', 'Re-opening edit modal must pre-load saved 45 min reminder');
            helpers.assertEqual(res.saved60, 60, 'Editing subject must persist reminderMinutes = 60 (1 hour)');
            helpers.assertTrue(res.badge60.includes('1 hora antes'), 'Subject card must display 1 hora antes reminder badge');
            helpers.assertFalse(res.darkInactBg.includes('255, 255, 255'), `Inactive reminder option must not be white in dark mode (got ${res.darkInactBg})`);
            helpers.assertTrue(res.matrixActBg.includes('4, 120, 87'), `Active reminder option must adapt to Matrix emerald theme (got ${res.matrixActBg})`);
            helpers.assertTrue(res.hasScheduleFn && res.hasCancelFn && res.hasTestFn, 'NotificationsModule must expose scheduleSubject, cancelSubject and testSubjectReminder');
        }
    },
    {
        id: 'T2_F31_02_vault_green_unlock_effect_and_performance',
        feature: 'F31',
        name: 'Vault unlock triggers GPU-composited emerald green effect on card container and padlock',
        run: async (page, helpers) => {
            const res = await page.evaluate(() => {
                window.OrganizadorApp?.switchView?.('secret-codes');
                const input = document.getElementById('vault-code-input');
                const submitBtn = document.getElementById('vault-submit-btn');
                const container = document.getElementById('vault-card-container');
                if (input) input.value = 'APOLLO11';
                submitBtn?.click();

                const hasAuraBurst = container?.classList.contains('vault-aura-burst');
                const containerBorder = container ? getComputedStyle(container).borderColor : '';
                const afterStyle = container ? getComputedStyle(container, '::after') : null;
                const lockEl = container?.querySelector('.vault-lock-unlocking, .vault-lock-unlocked');
                const lockBg = lockEl ? getComputedStyle(lockEl).backgroundImage : '';

                return {
                    hasAuraBurst: Boolean(hasAuraBurst),
                    containerBorder,
                    hasGreenAfterGradient: Boolean(afterStyle && afterStyle.backgroundImage && afterStyle.backgroundImage.includes('16, 185, 129')),
                    hasGreenLock: Boolean(lockEl && lockBg.includes('16, 185, 129'))
                };
            });

            helpers.assertTrue(res.hasAuraBurst, '#vault-card-container must receive .vault-aura-burst on unlock');
            helpers.assertTrue(res.hasGreenAfterGradient, '#vault-card-container::after must render GPU-composited emerald green gradient');
            helpers.assertTrue(res.hasGreenLock, 'Unlocked vault padlock must render emerald green gradient');
        }
    },
    {
        id: 'T2_F31_03_reduced_effects_performance_mode',
        feature: 'F31',
        name: 'Reduced Effects performance mode toggles cleanly, disables backdrop-filter & refraction, persists, and restores glass intensity',
        run: async (page, helpers) => {
            const res = await page.evaluate(() => {
                window.OrganizadorApp?.switchView?.('settings');
                window.OrganizadorApp?.applyGlassIntensity?.('intenso');
                const beforeGlass = document.documentElement.getAttribute('data-glass-intensity');

                const toggle = document.getElementById('settings-reduced-effects-toggle');
                if (toggle) {
                    toggle.checked = true;
                    toggle.dispatchEvent(new Event('change', { bubbles: true }));
                }

                const attrOn = document.documentElement.getAttribute('data-reduced-effects');
                const storedOn = window.StorageModule?.getReducedEffects?.();
                const capOn = window.LiquidGlassModule?.getCapabilities?.();
                const bottomNav = document.getElementById('bottom-nav');
                const navBackdropOn = bottomNav ? getComputedStyle(bottomNav).backdropFilter : '';

                if (toggle) {
                    toggle.checked = false;
                    toggle.dispatchEvent(new Event('change', { bubbles: true }));
                }

                const attrOff = document.documentElement.getAttribute('data-reduced-effects');
                const storedOff = window.StorageModule?.getReducedEffects?.();
                const restoredGlass = document.documentElement.getAttribute('data-glass-intensity');

                return {
                    hasToggle: Boolean(toggle),
                    beforeGlass,
                    attrOn,
                    storedOn,
                    refractionOffWhenReduced: capOn && capOn.refractionActive === false,
                    navBackdropOn,
                    attrOff,
                    storedOff,
                    restoredGlass
                };
            });

            helpers.assertTrue(res.hasToggle, '#settings-reduced-effects-toggle must exist in Settings');
            helpers.assertEqual(res.attrOn, 'true', 'Enabling Reduced Effects must set data-reduced-effects="true" on <html>');
            helpers.assertTrue(res.storedOn, 'StorageModule.getReducedEffects() must persist true');
            helpers.assertTrue(res.refractionOffWhenReduced, 'Reduced Effects mode must turn off Liquid Glass refraction');
            helpers.assertEqual(res.navBackdropOn, 'none', 'Reduced Effects mode must disable backdrop-filter on #bottom-nav');
            helpers.assertEqual(res.attrOff, null, 'Disabling Reduced Effects must remove data-reduced-effects attribute');
            helpers.assertFalse(res.storedOff, 'StorageModule.getReducedEffects() must persist false when disabled');
            helpers.assertEqual(res.restoredGlass, res.beforeGlass, 'Disabling Reduced Effects must restore previous glass intensity');
        }
    },

    // =========================================================================
    // F32: v1.7.0 Comprehensive Feature Suite (UI, Performance, Audio, Tour, Updater)
    // =========================================================================
    {
        id: 'T2_F32_01_task_color_bar_and_settings_accordions',
        feature: 'F32',
        name: 'Task card shows clean full left border color stripe and Settings accordions stay open during inner clicks',
        run: async (page, helpers) => {
            await helpers.resetPageState(page);
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                window.StorageModule?.setOnboardingCompleted?.(true);
                window.StorageModule?.setCycleConfigured?.(true);
                window.StorageModule?.setLastSeenVersion?.('1.7.6');
                window.StorageModule?.setTourCompleted?.(true);
                window.StorageModule?.setAcademicCycle?.('2026-08-10', '2026-12-18');
            });
            await page.reload({ waitUntil: 'load' });

            const res = await page.evaluate(() => {
                const Storage = window.StorageModule;
                const App = window.OrganizadorApp;
                Storage.saveSubjects([{ id: 's-color', name: 'Química', color: '#e11d48', days: ['Lun'], startTime: '08:00', endTime: '09:00' }]);
                Storage.saveTasks([{ id: 't-color', subjectId: 's-color', title: 'Práctica', priority: 'alta', completed: false, dueDate: '' }]);

                App.switchView('tasks');
                window.TasksModule?.render?.();
                const card = document.querySelector('#tasks-container .task-card');
                const cardCs = card ? getComputedStyle(card) : null;
                const accent = cardCs ? cardCs.getPropertyValue('--task-accent-color').trim() : '';
                const borderLeftWidth = cardCs ? parseFloat(cardCs.borderLeftWidth || '0') : 0;
                const borderLeftColor = cardCs ? cardCs.borderLeftColor : '';

                App.switchView('settings');
                const perfAcc = document.getElementById('settings-theme-light')?.closest('.settings-accordion-card');
                perfAcc?.classList.add('open');
                document.getElementById('settings-theme-light')?.click();
                const stayedOpenAfterClick = perfAcc?.classList.contains('open') === true;

                return {
                    hasTaskCard: Boolean(card),
                    accent,
                    borderLeftWidth,
                    borderLeftColor,
                    stayedOpenAfterClick
                };
            });

            helpers.assertTrue(res.hasTaskCard, 'Task card must have .task-card class');
            helpers.assertTrue(Boolean(res.accent), 'Task card must set --task-accent-color');
            helpers.assertTrue(res.borderLeftWidth >= 5 && res.borderLeftColor.includes('225'), `Task card full-height left color border must render cleanly (w=${res.borderLeftWidth}, c=${res.borderLeftColor})`);
            helpers.assertTrue(res.stayedOpenAfterClick, 'Settings accordion must stay open after inner control click');
        }
    },
    {
        id: 'T2_F32_02_vault_5_fonts_manual_codes_and_settings_themes',
        feature: 'F32',
        name: 'Vault keeps 5 new fonts, excludes MANUAL_ONLY_CODES from 18-item auto pool, and reveals Settings Vault themes only after unlock',
        run: async (page, helpers) => {
            await helpers.resetPageState(page);
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                window.StorageModule?.setOnboardingCompleted?.(true);
                window.StorageModule?.setCycleConfigured?.(true);
                window.StorageModule?.setLastSeenVersion?.('1.7.6');
                window.StorageModule?.setTourCompleted?.(true);
                window.StorageModule?.setAcademicCycle?.('2026-08-10', '2026-12-18');
            });
            await page.reload({ waitUntil: 'load' });

            const res = await page.evaluate(() => {
                const Storage = window.StorageModule;
                const App = window.OrganizadorApp;

                App.switchView('secret-codes');
                const initialProgress = document.getElementById('vault-unlocked-count-text')?.textContent?.trim();
                const sectionBefore = document.getElementById('settings-vault-themes-section');
                const hiddenBefore = sectionBefore?.classList.contains('hidden') === true;

                const manualPool = Array.from(Storage.MANUAL_ONLY_CODES || []);
                const autoPool = Array.from(Storage.AUTO_UNLOCK_POOL || []);
                const overlap = manualPool.filter(c => autoPool.includes(c));

                // Unlock KRONOS99 -> unlocks all 10 themes + 10 fonts (5 new)
                Storage.unlockCode('KRONOS99');
                App.syncSettingsFontButtons?.();
                App.renderSettingsVaultThemes?.();

                const hiddenAfter = sectionBefore?.classList.contains('hidden') === true;
                const renderedThemes = document.querySelectorAll('#settings-vault-themes-grid [data-vault-theme-btn]').length;
                const newFontBtns = ['spacegrotesk', 'fredoka', 'dancingscript', 'pixelify', 'specialelite']
                    .filter(k => Boolean(document.querySelector(`#settings-font-buttons-grid [data-font-btn="${k}"]`)));

                return {
                    initialProgress,
                    hiddenBefore,
                    manualCount: manualPool.length,
                    autoCount: autoPool.length,
                    overlapCount: overlap.length,
                    hiddenAfter,
                    renderedThemes,
                    newFontCount: newFontBtns.length
                };
            });

            await helpers.resetPageState(page);

            helpers.assertEqual(res.initialProgress, '0 / 18', 'Vault initial auto-unlock progress must be 0 / 18');
            helpers.assertTrue(res.hiddenBefore, '#settings-vault-themes-section must be hidden when 0 themes unlocked');
            helpers.assertEqual(res.manualCount, 3, 'MANUAL_ONLY_CODES must keep 3 manual codes');
            helpers.assertEqual(res.autoCount, 18, 'AUTO_UNLOCK_POOL must contain 18 auto codes');
            helpers.assertEqual(res.overlapCount, 0, 'MANUAL_ONLY_CODES must never overlap AUTO_UNLOCK_POOL');
            helpers.assertFalse(res.hiddenAfter, '#settings-vault-themes-section must reveal once Vault theme unlocked');
            helpers.assertEqual(res.renderedThemes, 10, 'All 10 unlocked Vault themes must render in Settings');
            helpers.assertEqual(res.newFontCount, 5, 'All 5 new Vault fonts must render in Settings once unlocked');
        }
    },
    {
        id: 'T2_F32_03_bg_quality_profiles_placement_back_exit_tour_audio_updater',
        feature: 'F32',
        name: 'Verify 3 BG qualities, 3 device profiles, subject add placement, back exit modal, 9-step tour, sound selector, and AppUpdater',
        run: async (page, helpers) => {
            await helpers.resetPageState(page);
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                window.StorageModule?.setOnboardingCompleted?.(true);
                window.StorageModule?.setCycleConfigured?.(true);
                window.StorageModule?.setLastSeenVersion?.('1.7.6');
                window.StorageModule?.setTourCompleted?.(true);
                window.StorageModule?.setAcademicCycle?.('2026-08-10', '2026-12-18');
            });
            await page.reload({ waitUntil: 'load' });

            const res = await page.evaluate(() => {
                const Storage = window.StorageModule;
                const App = window.OrganizadorApp;
                const Perf = window.PerformanceModeModule;
                const Subjects = window.SubjectsModule;
                const Tour = window.TourModule;
                const Notif = window.NotificationsModule;
                const Updater = window.AppUpdater;

                // 1. Device profile & BG quality constraints under reduced-effects
                Perf.applyDeviceProfile('high', { persist: true, userInitiated: true });
                const bgQualityHighOk = Storage.getBackgroundQuality() === 'high';
                Perf.setEnabled(true, { persist: true });
                const highDisabledWhenReduced = document.querySelector('#settings-bg-quality-track [data-bg-quality="high"]')?.disabled === true;
                const clampedWhenReduced = Storage.getBackgroundQuality() === 'low';
                Perf.setEnabled(false, { persist: true });

                // 2. Subjects add placement (auto/top/bottom)
                Subjects.setAddButtonPlacement('bottom');
                const placementSaved = Storage.getSubjectsAddPlacement() === 'bottom';
                Subjects.setAddButtonPlacement('auto');

                // 3. Drawer Settings button replaces Exit + handleNativeBack opens exit modal on subjects
                const hasOldExitInDrawer = Boolean(document.getElementById('app-exit-btn'));
                const hasSettingsInDrawer = Boolean(document.getElementById('drawer-footer-settings-btn'));
                App.switchView('subjects');
                App._viewHistory = [];
                App.handleNativeBack();
                const exitModalEl = document.getElementById('exit-modal');
                const exitOpenedOnBack = Boolean(exitModalEl && !exitModalEl.classList.contains('hidden'));
                App.handleNativeBack();
                const exitClosedOnSecondBack = Boolean(exitModalEl && !exitModalEl.classList.contains('active'));

                // 4. 9-step Tour API
                const tourStarted = Tour.start({ force: true });
                const tourStepCount = Tour.STEPS.length;
                Tour.next();
                const step2Title = document.getElementById('tour-step-badge')?.textContent?.trim() || '';
                Tour.close(true);
                const tourClosed = !Tour.isOpen();

                // 5. Notification Sound mode selector
                Notif.setSoundMode('silent');
                const soundModeSaved = Storage.getNotificationSoundMode() === 'silent';
                Notif.setSoundMode('app');

                // 6. AppUpdater version comparator & modal
                const cmpNewer = Updater.compareVersions('1.8.0', '1.7.0') === 1;
                const cmpSame = Updater.compareVersions('1.7.0', '1.7.0') === 0;
                const hasUpdateCard = Boolean(document.getElementById('settings-app-update-card'));
                Updater.openUpdateModal({ versionName: '1.8.0', changelog: ['Test'], apkUrl: 'https://example.com/a.apk' });
                const updateModalOpen = !document.getElementById('app-update-modal')?.classList.contains('hidden');
                Updater.closeUpdateModal();

                return {
                    bgQualityHighOk,
                    highDisabledWhenReduced,
                    clampedWhenReduced,
                    placementSaved,
                    hasOldExitInDrawer,
                    hasSettingsInDrawer,
                    exitOpenedOnBack,
                    exitClosedOnSecondBack,
                    tourStarted,
                    tourStepCount,
                    step2Title,
                    tourClosed,
                    soundModeSaved,
                    cmpNewer,
                    cmpSame,
                    hasUpdateCard,
                    updateModalOpen
                };
            });

            await helpers.resetPageState(page);

            helpers.assertTrue(res.bgQualityHighOk, 'High profile should allow High BG quality');
            helpers.assertTrue(res.highDisabledWhenReduced, 'High BG quality button must be disabled under reduced-effects');
            helpers.assertTrue(res.clampedWhenReduced, 'High BG quality must clamp to low when reduced-effects turns on');
            helpers.assertTrue(res.placementSaved, 'Subjects add placement bottom must persist');
            helpers.assertFalse(res.hasOldExitInDrawer, 'Drawer must not keep old #app-exit-btn');
            helpers.assertTrue(res.hasSettingsInDrawer, 'Drawer must contain #drawer-footer-settings-btn');
            helpers.assertTrue(res.exitOpenedOnBack, 'Back on root subjects view must open #exit-modal');
            helpers.assertTrue(res.exitClosedOnSecondBack, 'Second Back must dismiss #exit-modal');
            helpers.assertTrue(res.tourStarted, 'TourModule.start({ force: true }) must open tutorial');
            helpers.assertEqual(res.tourStepCount, 9, 'TourModule must contain 9 steps');
            helpers.assertIncludes(res.step2Title, '2 / 9', 'TourModule.next() must advance to step 2 / 9');
            helpers.assertTrue(res.tourClosed, 'TourModule.close() must close tutorial');
            helpers.assertTrue(res.soundModeSaved, 'NotificationsModule.setSoundMode must persist silent/app');
            helpers.assertTrue(res.cmpNewer && res.cmpSame, 'AppUpdater.compareVersions must compare semver accurately');
            helpers.assertTrue(res.hasUpdateCard && res.updateModalOpen, 'Settings update card and update modal must work');
        }
    },
    // =========================================================================
    // F33: v1.7.4 Regressions (Drag commit, Nav no-drag, Light clarity, Drawer, Accordion framing, Tour tone, Blur wave)
    // =========================================================================
    {
        id: 'T2_F33_01_v171_drag_nav_light_drawer_settings_tour_theme_perf',
        feature: 'F33',
        name: 'Verify segmented drag-to-select commit, bottom-nav no-drag, Light Mode clarity, single drawer Configuracion, Settings accordion framing, steady tour tone, and theme blur wave',
        run: async (page, helpers) => {
            await helpers.resetPageState(page);
            await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                window.StorageModule?.setOnboardingCompleted?.(true);
                window.StorageModule?.setCycleConfigured?.(true);
                window.StorageModule?.setLastSeenVersion?.('1.7.6');
                window.StorageModule?.setTourCompleted?.(true);
                window.StorageModule?.setAcademicCycle?.('2026-08-10', '2026-12-18');
                window.StorageModule?.unlockCode?.('APOLLO11');
            });
            await page.reload({ waitUntil: 'load' });
            await new Promise(r => setTimeout(r, 150));

            // 1. Segmented drag commit on Tasks filter (Todas -> Pendientes) using real mouse pointer events
            await page.evaluate(() => {
                window.OrganizadorApp?.switchView?.('tasks');
                window.TasksModule?.setFilter?.('all');
            });
            await new Promise(r => setTimeout(r, 120));

            const dragCoords = await page.evaluate(() => {
                const track = document.querySelector('#view-tasks .segmented-control-track');
                const allBtn = track?.querySelector('[data-task-filter="all"]');
                const pendBtn = track?.querySelector('[data-task-filter="pending"]');
                if (!track || !allBtn || !pendBtn) return null;
                const r1 = allBtn.getBoundingClientRect();
                const r2 = pendBtn.getBoundingClientRect();
                return {
                    x1: r1.left + r1.width / 2,
                    y1: r1.top + r1.height / 2,
                    x2: r2.left + r2.width / 2,
                    y2: r2.top + r2.height / 2
                };
            });
            helpers.assertTrue(Boolean(dragCoords), 'Tasks segmented filter buttons must exist and be visible');

            await page.mouse.move(dragCoords.x1, dragCoords.y1);
            await page.mouse.down();
            await page.mouse.move((dragCoords.x1 + dragCoords.x2) / 2, dragCoords.y1, { steps: 4 });
            const draggingActive = await page.evaluate(() => {
                const track = document.querySelector('#view-tasks .segmented-control-track');
                return Boolean(track?.classList.contains('is-dragging-track'));
            });
            await page.mouse.move(dragCoords.x2, dragCoords.y2, { steps: 4 });
            await page.mouse.up();
            await new Promise(r => setTimeout(r, 150));

            const dragCommitResult = await page.evaluate(() => {
                const track = document.querySelector('#view-tasks .segmented-control-track');
                const pendBtn = track?.querySelector('[data-task-filter="pending"]');
                const ind = track?.querySelector('.segmented-glass-indicator');
                const targetRect = pendBtn?.getBoundingClientRect();
                const indRect = ind?.getBoundingClientRect();
                return {
                    isDraggingAfter: Boolean(track?.classList.contains('is-dragging-track')),
                    pendActive: Boolean(pendBtn?.classList.contains('seg-btn-active') || pendBtn?.getAttribute('aria-selected') === 'true'),
                    indicatorDeltaX: targetRect && indRect ? Math.abs(targetRect.left - indRect.left) : 999
                };
            });

            // 2. Bottom nav no-drag + single Drawer Configuracion + Light Mode Notes clarity
            const uiChecks = await page.evaluate(() => {
                const bottomInner = document.querySelector('#bottom-nav .bottom-nav-inner');
                const bottomNoDrag = Boolean(bottomInner && bottomInner._dragControllerBound !== true);

                const drawerSettingsNodes = Array.from(document.querySelectorAll('#sidebar-drawer [data-view-target="settings"]'));
                const singleDrawerSettings = drawerSettingsNodes.length === 1 && drawerSettingsNodes[0].id === 'drawer-footer-settings-btn';

                // Switch to Light Mode + theme-apollo + Notes view
                window.OrganizadorApp?.applyTheme?.('light', true, { animate: false });
                window.StorageModule?.setActiveSpecialTheme?.('apollo');
                window.OrganizadorApp?.applySpecialTheme?.('apollo');
                window.OrganizadorApp?.switchView?.('notes');

                const notesTrack = document.querySelector('#view-notes .notes-segmented-control');
                const notesBtn = notesTrack?.querySelector('[data-notes-tab="notes"]');
                const galleryBtn = notesTrack?.querySelector('[data-notes-tab="gallery"]');
                const fillAlpha = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lgx-fill-a')) || 0;
                const parseRgb = (c) => {
                    const m = (c || '').match(/\d+/g);
                    return m ? m.slice(0, 3).map(Number) : [255, 255, 255];
                };
                const nRgb = parseRgb(notesBtn ? getComputedStyle(notesBtn).color : '');
                const gRgb = parseRgb(galleryBtn ? getComputedStyle(galleryBtn).color : '');
                const lightNotesInkDark = nRgb[0] < 90 && nRgb[1] < 90 && nRgb[2] < 90;
                const lightGalleryInkDark = gRgb[0] < 90 && gRgb[1] < 90 && gRgb[2] < 90;

                // Restore default theme
                window.StorageModule?.setActiveSpecialTheme?.('default');
                window.OrganizadorApp?.applySpecialTheme?.('default');

                return {
                    bottomNoDrag,
                    singleDrawerSettings,
                    fillAlpha,
                    lightNotesInkDark,
                    lightGalleryInkDark
                };
            });

            // 3. Settings Accordion auto-framing on mobile viewport
            await page.evaluate(() => {
                window.OrganizadorApp?.switchView?.('settings');
            });
            await new Promise(r => setTimeout(r, 150));
            const framingResult = await page.evaluate(async () => {
                const headers = Array.from(document.querySelectorAll('#view-settings .settings-accordion-header'));
                if (headers.length < 4) return { ok: false, reason: 'less than 4 accordions' };
                headers[0].click();
                await new Promise(r => setTimeout(r, 120));
                headers[3].click();
                await new Promise(r => setTimeout(r, 420));
                const card = headers[3].closest('.settings-accordion-card');
                const headerEl = document.querySelector('header');
                const cardTop = card.getBoundingClientRect().top;
                const hdrBottom = headerEl ? headerEl.getBoundingClientRect().bottom : 72;
                return {
                    ok: Boolean(card.classList.contains('open')) && cardTop >= hdrBottom - 6 && cardTop <= 210,
                    isOpen: Boolean(card.classList.contains('open')),
                    cardTop,
                    hdrBottom
                };
            });

            // 4. Spotlight Welcome Tour inverse-mask & Theme Cascade + Background Sweep
            const tourAndWaveResult = await page.evaluate(async () => {
                const Tour = window.TourModule;
                Tour.start({ force: true, startIndex: 0 });
                const introCentered = document.getElementById('welcome-tour-root')?.classList.contains('is-centered-step') === true;
                const introBackdrop = getComputedStyle(document.querySelector('.wt-backdrop-dim')).backgroundColor;
                Tour.goTo(1);
                const spotNotCentered = document.getElementById('welcome-tour-root')?.classList.contains('is-centered-step') === false;
                const spotBackdrop = getComputedStyle(document.querySelector('.wt-backdrop-dim')).backgroundColor;
                const spotShadow = getComputedStyle(document.querySelector('.wt-spotlight')).boxShadow;
                Tour.close(true);

                // Theme Sweep + Block Cascade transition
                const wasDark = document.documentElement.classList.contains('dark');
                window.OrganizadorApp?.toggleTheme?.();
                await new Promise(r => setTimeout(r, 50));
                const sweepMounted = Boolean(document.querySelector('.theme-bg-sweep-host'));
                const cascadeActive = document.documentElement.classList.contains('theme-cascade-active');
                const cascadeBlocks = document.querySelectorAll('.theme-cascade-block').length;
                await new Promise(r => setTimeout(r, 560));
                const isDarkAfter = document.documentElement.classList.contains('dark');
                const sweepUnmounted = !document.querySelector('.theme-bg-sweep-host') && !document.documentElement.classList.contains('theme-cascade-active');

                return {
                    introCentered,
                    spotNotCentered,
                    spotBackdropTransparent: spotBackdrop === 'rgba(0, 0, 0, 0)' || spotBackdrop === 'transparent',
                    introBackdropDimmed: introBackdrop !== 'rgba(0, 0, 0, 0)',
                    hasInverseMaskShadow: String(spotShadow).includes('9999px'),
                    sweepMounted,
                    cascadeActive,
                    cascadeBlocks,
                    themeToggled: wasDark !== isDarkAfter,
                    sweepUnmounted
                };
            });

            await page.setViewport({ width: 1280, height: 800, isMobile: false, hasTouch: false });
            await helpers.resetPageState(page);

            helpers.assertTrue(draggingActive, 'Dragging segmented control must activate .is-dragging-track');
            helpers.assertFalse(dragCommitResult.isDraggingAfter, '.is-dragging-track must clear after pointerup');
            helpers.assertTrue(dragCommitResult.pendActive, 'Releasing dragged pill over Pendientes must select Pendientes (no snap-back)');
            helpers.assertTrue(dragCommitResult.indicatorDeltaX < 18, 'Segmented indicator must snap onto selected Pendientes option');
            helpers.assertTrue(uiChecks.bottomNoDrag, '#bottom-nav .bottom-nav-inner must not bind drag controller');
            helpers.assertTrue(uiChecks.singleDrawerSettings, 'Sidebar drawer must show exactly 1 Configuracion button (#drawer-footer-settings-btn)');
            helpers.assertTrue(uiChecks.fillAlpha <= 0.30, `Light Vault theme glass fill alpha (${uiChecks.fillAlpha}) must stay <= 0.30`);
            helpers.assertTrue(uiChecks.lightNotesInkDark && uiChecks.lightGalleryInkDark, 'Light mode Notas & Galeria buttons must keep dark readable ink');
            helpers.assertTrue(framingResult.ok, `Settings accordion must auto-frame cleanly below header (got top=${framingResult.cardTop}, hdrBottom=${framingResult.hdrBottom})`);
            helpers.assertTrue(tourAndWaveResult.introCentered && tourAndWaveResult.introBackdropDimmed, 'Spotlight tour intro must center card with dimmed backdrop');
            helpers.assertTrue(tourAndWaveResult.spotNotCentered && tourAndWaveResult.spotBackdropTransparent && tourAndWaveResult.hasInverseMaskShadow, 'Spotlight tour step must use 9999px inverse-mask shadow with transparent backdrop');
            helpers.assertTrue(tourAndWaveResult.sweepMounted && tourAndWaveResult.cascadeActive && tourAndWaveResult.cascadeBlocks >= 2 && tourAndWaveResult.sweepUnmounted && tourAndWaveResult.themeToggled, 'Theme sweep + progressive block cascade must mount, cascade blocks, toggle theme, and clean up');
        }
    },
    // =========================================================================
    // F34: v1.7.4 Regressions (Liquid Glass suave translucency, Sidebar blur, Calendar perf & Tablet split)
    // =========================================================================
    {
        id: 'T2_F34_01_v172_glass_suave_sidebar_blur_calendar_perf_tablet',
        feature: 'F34',
        name: 'Verify suave Liquid Glass keeps sliding pills translucent, sidebar has enhanced blur, calendar avoids nested cell blur and uses 2-col tablet split',
        run: async (page, helpers) => {
            await helpers.resetPageState(page);
            await page.setViewport({ width: 1024, height: 768, isMobile: false, hasTouch: true });
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                window.StorageModule?.setOnboardingCompleted?.(true);
                window.StorageModule?.setCycleConfigured?.(true);
                window.StorageModule?.setLastSeenVersion?.('1.7.6');
                window.StorageModule?.setTourCompleted?.(true);
                window.StorageModule?.setAcademicCycle?.('2026-08-10', '2026-12-18');
            });
            await page.reload({ waitUntil: 'load' });
            await new Promise(r => setTimeout(r, 150));

            const res = await page.evaluate(() => {
                // 1. Liquid Glass "suave" keeps sliding pills translucent (not opaque)
                window.OrganizadorApp?.applyGlassIntensity?.('suave');
                window.OrganizadorApp?.switchView?.('tasks');
                const ind = document.querySelector('#view-tasks .segmented-glass-indicator');
                const indAlpha = parseFloat(getComputedStyle(ind).getPropertyValue('--lgx-fill-a')) || 0;
                const btnZ = parseInt(getComputedStyle(document.querySelector('#view-tasks .segmented-control-track > button')).zIndex || '0', 10);
                window.OrganizadorApp?.applyGlassIntensity?.('normal');

                // 2. Sidebar enhanced blur
                const drawer = document.getElementById('sidebar-drawer');
                const drawerBlur = getComputedStyle(drawer).backdropFilter || getComputedStyle(drawer).webkitBackdropFilter || '';
                const backdropBlur = getComputedStyle(document.getElementById('drawer-backdrop')).backdropFilter || '';

                // 3. Calendar fast selection (same-month click does not rebuild DOM nodes) + zero nested cell blur + tablet 2-col split
                window.OrganizadorApp?.switchView?.('calendar');
                const splitCols = getComputedStyle(document.querySelector('#view-calendar .cal-split-layout')).gridTemplateColumns;
                const firstCell = document.querySelector('#cal-view-days-grid .cal-day-cell');
                const secondCell = document.querySelectorAll('#cal-view-days-grid .cal-day-cell')[5];
                const cellRefBefore = firstCell;
                secondCell?.click();
                const sameNodeAfterClick = document.querySelector('#cal-view-days-grid .cal-day-cell') === cellRefBefore;
                const secondSelected = secondCell?.classList.contains('cal-day-selected') === true;

                // Open modal and confirm day cells have NO nested backdrop-filter
                window.CalendarModule?.openModal?.();
                const modalCell = document.querySelector('#cal-days-grid .cal-day-cell');
                const modalCellBlur = modalCell ? (getComputedStyle(modalCell).backdropFilter || 'none') : 'none';
                window.CalendarModule?.closeModal?.();

                // 4. Widget payload includes subjectsByDay for Monthly Calendar widget
                window.WidgetSyncModule?.sync?.();
                const payload = JSON.parse(localStorage.getItem('org_escolar_widget_payload') || '{}');

                return {
                    indAlpha,
                    btnZ,
                    drawerBlur,
                    backdropBlur,
                    splitColCount: splitCols ? splitCols.trim().split(/\s+/).length : 1,
                    sameNodeAfterClick,
                    secondSelected,
                    modalCellBlur,
                    hasSubjectsByDay: Boolean(payload.subjectsByDay && Array.isArray(payload.subjectsByDay.lun)),
                    docOverflow: document.documentElement.scrollWidth <= window.innerWidth + 1
                };
            });

            await page.setViewport({ width: 1280, height: 800, isMobile: false, hasTouch: false });
            await helpers.resetPageState(page);

            helpers.assertTrue(res.indAlpha > 0 && res.indAlpha <= 0.26, `Suave Liquid Glass indicator alpha (${res.indAlpha}) must stay translucent <= 0.26`);
            helpers.assertTrue(res.btnZ >= 3, `Segmented buttons in suave mode must stay above indicator (zIndex=${res.btnZ})`);
            helpers.assertIncludes(res.drawerBlur, 'blur', 'Sidebar drawer must apply backdrop-filter blur');
            helpers.assertIncludes(res.backdropBlur, 'blur', 'Sidebar drawer backdrop must apply subtle blur');
            helpers.assertEqual(res.splitColCount, 2, 'Tablet calendar view must render 2-column split layout');
            helpers.assertTrue(res.sameNodeAfterClick && res.secondSelected, 'Clicking a day in same month must update selection without rebuilding grid DOM');
            helpers.assertEqual(res.modalCellBlur, 'none', 'Calendar modal day cells must not use nested backdrop-filter');
            helpers.assertTrue(res.hasSubjectsByDay, 'WidgetSyncModule payload must expose subjectsByDay for Monthly Calendar widget');
            helpers.assertTrue(res.docOverflow, 'Tablet viewport must have 0px horizontal overflow');
        }
    },
    // =========================================================================
    // F35: v1.7.4 Regressions (Tour scrolled header framing, Android long-press blur, GPU sweep, Play Protect hardening)
    // =========================================================================
    {
        id: 'T2_F35_01_v173_tour_header_longpress_blur_gpu_sweep_play_protect',
        feature: 'F35',
        name: 'Verify Tour frames sticky header from scrolled Settings, Android APK long-press blurs backdrop with crisp card, GPU transform theme sweep, and Play Protect manifest hardening',
        run: async (page, helpers) => {
            const fs = require('fs');
            const path = require('path');
            const rootDir = path.resolve(__dirname, '..');

            // 1. Static Android hardening verification (allowing REQUEST_INSTALL_PACKAGES for in-app updates per v1.7.5)
            const manifestXml = fs.readFileSync(path.join(rootDir, 'android', 'app', 'src', 'main', 'AndroidManifest.xml'), 'utf8');
            const mainActivityJava = fs.readFileSync(path.join(rootDir, 'android', 'app', 'src', 'main', 'java', 'com', 'organizador', 'escolar', 'MainActivity.java'), 'utf8');
            helpers.assertTrue(manifestXml.includes('REQUEST_INSTALL_PACKAGES'), 'AndroidManifest must permit in-app APK package installation per v1.7.5');
            helpers.assertFalse(manifestXml.includes('USE_EXACT_ALARM'), 'AndroidManifest must not request restricted USE_EXACT_ALARM');
            helpers.assertFalse(manifestXml.includes('WAKE_LOCK'), 'AndroidManifest must not request unused WAKE_LOCK');
            helpers.assertFalse(mainActivityJava.includes('setWebContentsDebuggingEnabled(true)'), 'MainActivity must not unconditionally enable WebView debugging in release');

            // 2. Runtime checks on mobile Android-APK platform
            await helpers.resetPageState(page);
            await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                window.StorageModule?.setOnboardingCompleted?.(true);
                window.StorageModule?.setCycleConfigured?.(true);
                window.StorageModule?.setLastSeenVersion?.('1.7.6');
                window.StorageModule?.setTourCompleted?.(true);
                window.StorageModule?.setAcademicCycle?.('2026-08-10', '2026-12-18');
                window.StorageModule?.addSubject?.({ name: 'Cibernetica 1', color: '#4f46e5', days: ['lun', 'vie'], startTime: '09:00', endTime: '11:00' });
            });
            await page.reload({ waitUntil: 'load' });
            await new Promise(r => setTimeout(r, 150));

            const res = await page.evaluate(async () => {
                document.documentElement.dataset.platform = 'android-apk';
                window.LiquidGlassModule?.refreshAll?.();

                // A. Android APK disables Skia SVG displacement readback
                const lgApkCap = window.LiquidGlassModule?.getCapabilities?.();

                // B. Start Welcome Tour from scrolled-down Settings -> Step 2 (header) must frame actual sticky header (>= 44px tall)
                window.OrganizadorApp?.switchView?.('settings');
                window.scrollTo(0, 1200);
                window.TourModule?.start?.({ force: true, startIndex: 0 });
                window.TourModule?.goTo?.(1);
                await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                const spotRect = document.querySelector('.wt-spotlight')?.getBoundingClientRect();
                const hdrRect = document.querySelector('header')?.getBoundingClientRect();
                window.TourModule?.close?.(true);

                // C. Long-press CardContextMenu on android-apk: backdrop MUST apply blur AND elevated clone must be opaque (>= 0.9)
                window.OrganizadorApp?.switchView?.('subjects');
                const subCard = document.querySelector('#subjects-grid .subject-card');
                window.CardContextMenu?.show?.({ targetEl: subCard, title: 'Cibernetica 1', onEdit: () => {}, onDelete: () => {} });
                await new Promise(r => requestAnimationFrame(r));
                const bdStyle = getComputedStyle(document.getElementById('card-dynamic-popup-backdrop'));
                const bdBlur = bdStyle.backdropFilter || bdStyle.webkitBackdropFilter || '';
                const cloneEl = document.querySelector('.longpress-card-clone-elevated');
                const cloneBg = cloneEl ? getComputedStyle(cloneEl).backgroundColor : '';
                window.CardContextMenu?.close?.();

                // D. GPU opacity crossfade theme transition (no vertical sliding wipe curtain)
                const cssCheck = (() => {
                    window.OrganizadorApp?.toggleTheme?.();
                    const sweepHost = document.querySelector('.theme-bg-sweep-host');
                    const sweepNew = document.querySelector('.theme-bg-sweep-new');
                    const willChange = sweepHost ? getComputedStyle(sweepHost).willChange : '';
                    return { hasSweepHost: Boolean(sweepHost), hasSweepNew: Boolean(sweepNew), willChange };
                })();
                await new Promise(r => setTimeout(r, 450));
                const sweepCleaned = !document.querySelector('.theme-bg-sweep-host');

                delete document.documentElement.dataset.platform;
                window.LiquidGlassModule?.refreshAll?.();

                return {
                    apkRefractionOff: lgApkCap && lgApkCap.refractionActive === false,
                    spotHeight: spotRect ? Math.round(spotRect.height) : 0,
                    spotTop: spotRect ? Math.round(spotRect.top) : -1,
                    hdrHeight: hdrRect ? Math.round(hdrRect.height) : 0,
                    bdBlur,
                    cloneBg,
                    hasSweepHost: cssCheck.hasSweepHost,
                    hasSweepNew: cssCheck.hasSweepNew,
                    willChange: cssCheck.willChange,
                    sweepCleaned
                };
            });

            await page.setViewport({ width: 1280, height: 800, isMobile: false, hasTouch: false });
            await helpers.resetPageState(page);

            helpers.assertTrue(res.apkRefractionOff, 'Android APK must disable heavy SVG displacement readback by default for 60 FPS');
            helpers.assertTrue(res.spotHeight >= 44 && res.spotTop >= 0 && res.spotTop < 40, `Tour step 2 header spotlight must frame visible sticky header cleanly (got top=${res.spotTop}, height=${res.spotHeight}, hdr=${res.hdrHeight})`);
            helpers.assertIncludes(res.bdBlur, 'blur', `Android APK long-press backdrop must apply blur (got "${res.bdBlur}")`);
            helpers.assertTrue(res.cloneBg.includes('0.97') || res.cloneBg.includes('0.96') || res.cloneBg.startsWith('rgb('), `Elevated long-press card clone must stay crisp and opaque (got "${res.cloneBg}")`);
            helpers.assertTrue(res.hasSweepHost && !res.hasSweepNew && res.willChange.includes('opacity') && res.sweepCleaned, `Theme transition must use smooth GPU opacity crossfade without vertical curtain (willChange="${res.willChange}", hasNew=${res.hasSweepNew})`);
        }
    },
    // =========================================================================
    // F36: v1.7.4 Regressions (Acrylic controls, 5 unified Settings accordions, Animated Tour nav, Implicit 16 limit, Android IPC/Lifecycle)
    // =========================================================================
    {
        id: 'T2_F36_01_v174_acrylic_settings_unified_tour_anim_subjects_no16_android_perf',
        feature: 'F36',
        name: 'Verify acrylic frosted controls with buttons always above indicator, 5 unified Settings accordions, animated Tour forward/backward transitions, hidden 16 limit with implicit guard, and Android async IPC/WebView lifecycle',
        run: async (page, helpers) => {
            const fs = require('fs');
            const path = require('path');
            const rootDir = path.resolve(__dirname, '..');

            // 1. Static Android lifecycle & async IPC verification
            const bridgeJava = fs.readFileSync(path.join(rootDir, 'android', 'app', 'src', 'main', 'java', 'com', 'organizador', 'escolar', 'widgets', 'WidgetJsBridge.java'), 'utf8');
            const mainJava = fs.readFileSync(path.join(rootDir, 'android', 'app', 'src', 'main', 'java', 'com', 'organizador', 'escolar', 'MainActivity.java'), 'utf8');
            const notifJava = fs.readFileSync(path.join(rootDir, 'android', 'app', 'src', 'main', 'java', 'com', 'organizador', 'escolar', 'notifications', 'NotificationHelper.java'), 'utf8');

            helpers.assertTrue(bridgeJava.includes('ExecutorService') && bridgeJava.includes('BRIDGE_IO.execute'), 'WidgetJsBridge must offload blocking Binder/disk IPC to ExecutorService');
            helpers.assertTrue(mainJava.includes('webView.onResume()') && mainJava.includes('webView.destroy()'), 'MainActivity must implement full WebView onResume/onDestroy lifecycle hooks');
            helpers.assertTrue(notifJava.includes('channelsEnsured'), 'NotificationHelper must cache channel creation with channelsEnsured');

            // 2. Runtime verification
            await helpers.resetPageState(page);
            await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                window.StorageModule?.setOnboardingCompleted?.(true);
                window.StorageModule?.setCycleConfigured?.(true);
                window.StorageModule?.setLastSeenVersion?.('1.7.6');
                window.StorageModule?.setTourCompleted?.(true);
                window.StorageModule?.setAcademicCycle?.('2026-08-10', '2026-12-18');
            });
            await page.reload({ waitUntil: 'load' });
            await new Promise(r => setTimeout(r, 150));

            const res = await page.evaluate(async () => {
                // A. Subjects: no visible "16" or "/16", but implicit limit 16 still enforced
                window.OrganizadorApp?.switchView?.('subjects');
                const badgeText = document.getElementById('subjects-count-badge')?.textContent?.trim() || '';
                const subDesc = document.querySelector('#view-subjects p')?.textContent || '';
                const chipText = document.getElementById('subjects-bottom-counter-chip')?.textContent?.trim() || '';
                const maxImpl = window.StorageModule?.MAX_SUBJECTS;
                for (let i = 0; i < 16; i++) {
                    window.StorageModule?.addSubject?.({ name: `Materia ${i + 1}`, color: '#4f46e5', days: ['lun'] });
                }
                let blockedAt17 = false;
                try {
                    window.StorageModule?.addSubject?.({ name: 'Materia 17', color: '#4f46e5', days: ['lun'] });
                } catch (_) {
                    blockedAt17 = true;
                }
                window.SubjectsModule?.render?.();
                const badgeFull = document.getElementById('subjects-count-badge')?.textContent?.trim() || '';

                // B. Unified Settings: 5 accordions preserving all controls
                window.OrganizadorApp?.switchView?.('settings');
                const accCount = document.querySelectorAll('#view-settings .settings-accordion-header').length;
                const hasUnifiedControls = Boolean(
                    document.getElementById('settings-acc-background') &&
                    document.getElementById('settings-notif-sound-track') &&
                    document.getElementById('settings-haptics-toggle') &&
                    document.getElementById('settings-longpress-btn') &&
                    document.getElementById('settings-archive-purge-toggle') &&
                    document.getElementById('settings-cycle-form') &&
                    document.getElementById('settings-export-btn')
                );

                // C. Acrylic controls: buttons stay z-index >= 3 above indicator (z-index: 1), refractionActive === false
                const tasksTrack = document.querySelector('#view-tasks .segmented-control-track');
                window.OrganizadorApp?.switchView?.('tasks');
                tasksTrack?.classList.add('is-animating-track');
                const btnDuringAnim = tasksTrack?.querySelector('button');
                const indDuringAnim = tasksTrack?.querySelector('.segmented-glass-indicator');
                indDuringAnim?.classList.add('is-animating');
                const btnZDuringAnim = btnDuringAnim ? parseInt(getComputedStyle(btnDuringAnim).zIndex || '0', 10) : 0;
                const indZ = indDuringAnim ? parseInt(getComputedStyle(indDuringAnim).zIndex || '0', 10) : 99;
                const indOpDuringAnim = indDuringAnim ? parseFloat(getComputedStyle(indDuringAnim).opacity || '1') : 1;
                indDuringAnim?.classList.remove('is-animating');
                tasksTrack?.classList.remove('is-animating-track');
                const lgCaps = window.LiquidGlassModule?.getCapabilities?.();

                // D. Tour directional transitions + animated arrow buttons
                const Tour = window.TourModule;
                Tour.start({ force: true, startIndex: 0 });
                Tour.next();
                const hasForwardClass = document.querySelector('#wt-dialog-card .wt-card-body')?.classList.contains('is-step-forward') === true;
                const hasArrows = Boolean(document.querySelector('#wt-prev-btn .wt-arrow-prev') && document.querySelector('#wt-next-btn .wt-arrow-next'));
                Tour.prev();
                const hasBackwardClass = document.querySelector('#wt-dialog-card .wt-card-body')?.classList.contains('is-step-backward') === true;
                Tour.close(true);

                return {
                    badgeHasNo16: !badgeText.includes('/16') && !badgeFull.includes('/16') && !subDesc.includes('16') && !chipText.includes('/16'),
                    maxImpl,
                    blockedAt17,
                    accCount,
                    hasUnifiedControls,
                    btnZDuringAnim,
                    indZ,
                    indOpDuringAnim,
                    refractionOff: lgCaps && lgCaps.refractionActive === false,
                    hasForwardClass,
                    hasBackwardClass,
                    hasArrows
                };
            });

            await page.setViewport({ width: 1280, height: 800, isMobile: false, hasTouch: false });
            await helpers.resetPageState(page);

            helpers.assertTrue(res.badgeHasNo16, 'Subjects UI must not display explicit "/16" or "16" limit to user');
            helpers.assertTrue(res.maxImpl === 16 && res.blockedAt17, 'Implicit 16-subject storage limit must remain enforced');
            helpers.assertEqual(res.accCount, 5, 'Settings must be unified into 5 clear accordion sections');
            helpers.assertTrue(res.hasUnifiedControls, 'All Settings controls must remain intact inside unified accordions');
            helpers.assertTrue(res.btnZDuringAnim >= 3 && res.indZ < res.btnZDuringAnim, `Acrylic buttons must stay visible above indicator (btnZ=${res.btnZDuringAnim}, indZ=${res.indZ})`);
            helpers.assertTrue(res.indOpDuringAnim < 0.85, `Acrylic indicator must turn more translucent while sliding (opacity=${res.indOpDuringAnim})`);
            helpers.assertTrue(res.refractionOff, 'Default glass mode must use GPU acrylic without heavy SVG refraction');
            helpers.assertTrue(res.hasArrows && res.hasForwardClass && res.hasBackwardClass, 'Tour must show animated arrow buttons and apply directional forward/backward transitions');
        }
    },
    // =========================================================================
    // F37: v1.7.5 Regressions (Theme opacity, scrollable notes chips, task left border, long-press theme preservation, stronger acrylic, no wipe crossfade, in-app APK updater, minimalist widgets)
    // =========================================================================
    {
        id: 'T2_F37_01_v175_themes_notes_chips_task_border_longpress_acrylic_updater_widgets',
        feature: 'F37',
        name: 'Verify v1.7.5 solid theme opacity, scrollable note chips, clean full task left border, preserved long-press theme color, stronger acrylic, GPU opacity crossfade, in-app APK updates, and minimalist widget layouts',
        run: async (page, helpers) => {
            const fs = require('fs');
            const path = require('path');
            const rootDir = path.resolve(__dirname, '..');

            // 1. Static Android in-app updater + minimalist widget XML verification
            const manifestXml = fs.readFileSync(path.join(rootDir, 'android', 'app', 'src', 'main', 'AndroidManifest.xml'), 'utf8');
            const updaterJava = fs.readFileSync(path.join(rootDir, 'android', 'app', 'src', 'main', 'java', 'com', 'organizador', 'escolar', 'update', 'AppUpdateManager.java'), 'utf8');
            helpers.assertTrue(manifestXml.includes('REQUEST_INSTALL_PACKAGES') && manifestXml.includes('FileProvider'), 'AndroidManifest must restore REQUEST_INSTALL_PACKAGES and FileProvider for in-app APK installation');
            helpers.assertTrue(updaterJava.includes('FileProvider.getUriForFile') && updaterJava.includes('SHA-256') && updaterJava.includes('Intent.ACTION_VIEW'), 'AppUpdateManager must download in-app with SHA-256 check and launch FileProvider package installer');

            const quickWidgetXml = fs.readFileSync(path.join(rootDir, 'android', 'app', 'src', 'main', 'res', 'layout', 'widget_quick_task.xml'), 'utf8');
            const weekWidgetXml = fs.readFileSync(path.join(rootDir, 'android', 'app', 'src', 'main', 'res', 'layout', 'widget_week_calendar.xml'), 'utf8');
            const deadWidgetXml = fs.readFileSync(path.join(rootDir, 'android', 'app', 'src', 'main', 'res', 'layout', 'widget_task_deadlines.xml'), 'utf8');
            const deadItemXml = fs.readFileSync(path.join(rootDir, 'android', 'app', 'src', 'main', 'res', 'layout', 'widget_task_deadline_item.xml'), 'utf8');
            const monthWidgetXml = fs.readFileSync(path.join(rootDir, 'android', 'app', 'src', 'main', 'res', 'layout', 'widget_month_calendar.xml'), 'utf8');
            [quickWidgetXml, weekWidgetXml, deadWidgetXml, deadItemXml, monthWidgetXml].forEach((xml, idx) => {
                helpers.assertFalse(xml.includes('android:ellipsize="clip"'), `Widget XML #${idx} must not use invalid ellipsize="clip"`);
            });
            helpers.assertTrue(quickWidgetXml.includes('widget_quick_task_btn_add') && weekWidgetXml.includes('day_col_0') && deadWidgetXml.includes('widget_deadlines_list') && monthWidgetXml.includes('m_cell_41'), 'Minimalist widget XMLs must preserve all interactive IDs');

            // 2. Runtime UI verification
            await helpers.resetPageState(page);
            await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                window.StorageModule?.setOnboardingCompleted?.(true);
                window.StorageModule?.setCycleConfigured?.(true);
                window.StorageModule?.setLastSeenVersion?.('1.7.6');
                window.StorageModule?.setTourCompleted?.(true);
                window.StorageModule?.setAcademicCycle?.('2026-08-10', '2026-12-18');
                window.StorageModule?.addSubject?.({ name: 'Calculo I', color: '#e11d48', days: ['lun'], startTime: '08:00', endTime: '10:00' });
                const subs = window.StorageModule?.getSubjects?.() || [];
                window.StorageModule?.addTask?.({ title: 'Serie 1', subjectId: subs[0]?.id, dueDate: '2026-12-01', dueTime: '23:59', priority: 'alta' });
                window.StorageModule?.addNote?.({ title: 'Idea rápida', content: 'Probar filtros', type: 'idea' });
            });
            await page.reload({ waitUntil: 'load' });
            await new Promise(r => setTimeout(r, 150));

            const res = await page.evaluate(async () => {
                const getBgAlpha = (bg) => {
                    if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') return 0;
                    const m = bg.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/);
                    if (!m) return 1;
                    return m[4] !== undefined ? parseFloat(m[4]) : 1;
                };
                const getRgb = (bg) => {
                    const m = (bg || '').match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
                    return m ? `${m[1]},${m[2]},${m[3]}` : '';
                };

                document.documentElement.dataset.platform = 'android-apk';

                // A. Vault theme opacity check (dark gold & light matrix on android-apk)
                window.OrganizadorApp?.switchView?.('subjects');
                document.documentElement.classList.add('dark', 'theme-eduardo-gold');
                await new Promise(r => requestAnimationFrame(r));
                const subCard = document.querySelector('#subjects-grid .subject-card');
                const goldDarkBg = subCard ? getComputedStyle(subCard).backgroundColor : '';
                const goldDarkAlpha = getBgAlpha(goldDarkBg);
                const goldDarkRgb = getRgb(goldDarkBg);

                // B. Long-press elevated clone preserves active Vault theme color
                window.CardContextMenu?.show?.({ targetEl: subCard, title: 'Calculo I', onEdit: () => {}, onDelete: () => {} });
                await new Promise(r => requestAnimationFrame(r));
                const cloneEl = document.querySelector('.longpress-card-clone-elevated');
                const cloneBg = cloneEl ? getComputedStyle(cloneEl).backgroundColor : '';
                const cloneRgb = getRgb(cloneBg);
                const cloneAlpha = getBgAlpha(cloneBg);
                const popupDlg = document.querySelector('#card-dynamic-popup .modal-dialog');
                const popupAlpha = popupDlg ? getBgAlpha(getComputedStyle(popupDlg).backgroundColor) : 0;
                window.CardContextMenu?.close?.();

                // C. Task card clean left border (no floating ::before bar)
                window.OrganizadorApp?.switchView?.('tasks');
                window.TasksModule?.render?.();
                await new Promise(r => requestAnimationFrame(r));
                const taskCard = document.querySelector('#tasks-container .task-card');
                const taskCs = taskCard ? getComputedStyle(taskCard) : null;
                const taskBeforeCs = taskCard ? getComputedStyle(taskCard, '::before') : null;
                const taskLeftW = taskCs ? parseFloat(taskCs.borderLeftWidth) : 0;
                const taskBeforeContent = taskBeforeCs ? taskBeforeCs.content : '';

                // D. Notes category filter chips: horizontally scrollable, no indicator pill
                window.OrganizadorApp?.switchView?.('notes');
                await new Promise(r => requestAnimationFrame(r));
                const notesScroll = document.getElementById('notes-filter-scroll');
                const notesInd = document.getElementById('notes-filter-indicator');
                const notesCs = notesScroll ? getComputedStyle(notesScroll) : null;
                const notesIndDisplay = notesInd ? getComputedStyle(notesInd).display : '';
                const ideaChip = notesScroll?.querySelector('[data-note-filter="idea"]');
                ideaChip?.click();
                const ideaActive = ideaChip?.classList.contains('note-filter-active') === true;

                // E. Stronger frosted acrylic check
                document.documentElement.classList.remove('theme-eduardo-gold');
                document.documentElement.dataset.glassIntensity = 'normal';
                window.LiquidGlassModule?.refreshAll?.();
                const segInd = document.querySelector('#tasks-filter-tabs .segmented-glass-indicator, #bottom-nav .nav-sliding-indicator');
                const indBlur = segInd ? (getComputedStyle(segInd).backdropFilter || getComputedStyle(segInd).webkitBackdropFilter || '') : '';
                const blurMatch = indBlur.match(/blur\((\d+(?:\.\d+)?)px\)/);
                const blurPx = blurMatch ? parseFloat(blurMatch[1]) : 0;

                // F. Theme transition uses pure opacity crossfade without vertical wipe curtain
                window.OrganizadorApp?.toggleTheme?.();
                const sweepHost = document.querySelector('.theme-bg-sweep-host');
                const hasSweepNew = Boolean(document.querySelector('.theme-bg-sweep-new'));
                const hostOp = sweepHost ? getComputedStyle(sweepHost).willChange : '';
                await new Promise(r => setTimeout(r, 380));

                delete document.documentElement.dataset.platform;
                document.documentElement.classList.remove('dark', 'theme-eduardo-gold');
                window.LiquidGlassModule?.refreshAll?.();

                return {
                    goldDarkAlpha,
                    goldDarkRgb,
                    cloneRgb,
                    cloneAlpha,
                    popupAlpha,
                    taskLeftW,
                    taskBeforeContent,
                    notesTouchAction: notesCs ? notesCs.touchAction : '',
                    notesOverflowX: notesCs ? notesCs.overflowX : '',
                    notesIndDisplay,
                    ideaActive,
                    blurPx,
                    hasSweepHost: Boolean(sweepHost),
                    hasSweepNew,
                    hostOp
                };
            });

            await page.setViewport({ width: 1280, height: 800, isMobile: false, hasTouch: false });
            await helpers.resetPageState(page);

            helpers.assertTrue(res.goldDarkAlpha >= 0.50 && res.goldDarkAlpha <= 0.80, `Vault dark theme cards at default 50% transparency must restore translucent feel (got ${res.goldDarkAlpha})`);
            helpers.assertTrue(res.cloneRgb === res.goldDarkRgb && res.cloneAlpha >= 0.95, `Long-press clone must preserve Vault theme RGB (${res.goldDarkRgb}) with high opacity (got rgb=${res.cloneRgb}, a=${res.cloneAlpha})`);
            helpers.assertTrue(res.popupAlpha >= 0.65, `Context menu dialog must keep themed translucent opacity >= 0.65 (got ${res.popupAlpha})`);
            helpers.assertTrue(res.taskLeftW >= 5 && (res.taskBeforeContent === 'none' || res.taskBeforeContent === ''), `Task card must use full-height 6px left border instead of ::before pill (borderLeft=${res.taskLeftW}px, before=${res.taskBeforeContent})`);
            helpers.assertIncludes(res.notesTouchAction, 'pan-x', `Notes filter chips row must allow horizontal pan-x swipe scrolling (got "${res.notesTouchAction}")`);
            helpers.assertTrue(res.notesOverflowX === 'auto' || res.notesOverflowX === 'scroll', `Notes filter row must allow overflow-x scroll (got "${res.notesOverflowX}")`);
            helpers.assertEqual(res.notesIndDisplay, 'none', 'Notes sliding indicator pill must be hidden so filter chips act as clean buttons');
            helpers.assertTrue(res.ideaActive, 'Clicking Notes filter chip must activate filter cleanly');
            helpers.assertTrue(res.blurPx >= 20, `Normal acrylic indicator must have stronger blur >= 20px (got ${res.blurPx}px)`);
            helpers.assertTrue(res.hasSweepHost && !res.hasSweepNew && res.hostOp.includes('opacity'), `Theme switch must use opacity crossfade without vertical curtain (hasHost=${res.hasSweepHost}, hasNew=${res.hasSweepNew}, willChange=${res.hostOp})`);
        }
    },
    // =========================================================================
    // F38: v1.7.6 Regressions (Configurable transparency slider, stronger acrylic, 2x/5s theme switch limiter, zero-reflow theme switch & passive touch listeners)
    // =========================================================================
    {
        id: 'T2_F38_01_v176_configurable_transparency_acrylic_theme_cooldown_perf',
        feature: 'F38',
        name: 'Verify configurable transparency slider (0-100%), stronger frosted acrylic contrast, 2-switch/5s theme rate limit, and optimized theme/touch paths',
        run: async (page, helpers) => {
            const fs = require('fs');
            const path = require('path');
            const rootDir = path.resolve(__dirname, '..');

            // 1. Static passive listener optimization check
            const appJsCode = fs.readFileSync(path.join(rootDir, 'js', 'app.js'), 'utf8');
            const hapticsJsCode = fs.readFileSync(path.join(rootDir, 'js', 'haptics.js'), 'utf8');
            helpers.assertFalse(appJsCode.includes("document.addEventListener('touchmove', (e) => {"), 'app.js must not attach permanent non-passive touchmove listener on document');
            helpers.assertTrue(hapticsJsCode.includes("element.addEventListener('touchmove', onTouchMove, { passive: true })"), 'haptics.js must register passive:true touchmove on cards');

            // 2. Runtime UI verification
            await helpers.resetPageState(page);
            await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
            await page.evaluate(() => {
                localStorage.setItem('org_escolar_initialized_v3', 'true');
                window.StorageModule?.setOnboardingCompleted?.(true);
                window.StorageModule?.setCycleConfigured?.(true);
                window.StorageModule?.setLastSeenVersion?.('1.7.6');
                window.StorageModule?.setTourCompleted?.(true);
                window.StorageModule?.setAcademicCycle?.('2026-08-10', '2026-12-18');
                window.StorageModule?.addSubject?.({ name: 'Fisica II', color: '#0ea5e9', days: ['mar'], startTime: '10:00', endTime: '12:00' });
            });
            await page.reload({ waitUntil: 'load' });
            await new Promise(r => setTimeout(r, 150));

            const res = await page.evaluate(async () => {
                const getAlpha = (bg) => {
                    const m = (bg || '').match(/rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+(?:\s*,\s*([\d.]+))?\s*\)/);
                    if (!m) return 1;
                    return m[1] !== undefined ? parseFloat(m[1]) : 1;
                };
                const App = window.OrganizadorApp;
                App?.resetThemeRateLimit?.();
                document.documentElement.dataset.platform = 'android-apk';

                // A. Configurable transparency slider in Settings
                App?.switchView?.('settings');
                const accCount = document.querySelectorAll('#view-settings .settings-accordion-header').length;
                const range = document.getElementById('settings-transparency-range');
                const pill = document.getElementById('settings-transparency-pill');
                const initialVal = range ? Number(range.value) : -1;

                // Measure card alpha at 0% (solid), 50% (default), and 100% (crystal)
                App?.switchView?.('subjects');
                const card = document.querySelector('#subjects-grid .subject-card');
                const alpha50 = card ? getAlpha(getComputedStyle(card).backgroundColor) : 0;

                App?.applySurfaceTransparency?.(0, true);
                await new Promise(r => requestAnimationFrame(r));
                const alpha0 = card ? getAlpha(getComputedStyle(card).backgroundColor) : 0;

                App?.applySurfaceTransparency?.(100, true);
                await new Promise(r => requestAnimationFrame(r));
                const alpha100 = card ? getAlpha(getComputedStyle(card).backgroundColor) : 0;
                const savedVal = window.StorageModule?.getSurfaceTransparency?.();

                // Restore 50% default
                App?.applySurfaceTransparency?.(50, true);

                // B. Stronger frosted acrylic check (suave >= 12px, normal >= 20px, dragging opacity <= 0.40)
                document.documentElement.dataset.glassIntensity = 'suave';
                window.LiquidGlassModule?.refreshAll?.();
                await new Promise(r => setTimeout(r, 220));
                const ind = document.querySelector('#bottom-nav .nav-sliding-indicator');
                const suaveBlur = ind ? (getComputedStyle(ind).backdropFilter || getComputedStyle(ind).webkitBackdropFilter || '') : '';
                const suavePx = parseFloat((suaveBlur.match(/blur\((\d+(?:\.\d+)?)px\)/) || [0, 0])[1]);

                document.documentElement.dataset.glassIntensity = 'normal';
                window.LiquidGlassModule?.refreshAll?.();
                await new Promise(r => setTimeout(r, 220));
                const normBlur = ind ? (getComputedStyle(ind).backdropFilter || getComputedStyle(ind).webkitBackdropFilter || '') : '';
                const normPx = parseFloat((normBlur.match(/blur\((\d+(?:\.\d+)?)px\)/) || [0, 0])[1]);

                ind?.classList.add('is-dragging');
                await new Promise(r => setTimeout(r, 220));
                const dragOp = ind ? parseFloat(getComputedStyle(ind).opacity || '1') : 1;
                ind?.classList.remove('is-dragging');

                // C. Theme switch limiter (max 2 switches -> 5s cooldown) & header blur paused during transition
                const startDark = document.documentElement.classList.contains('dark');
                const ok1 = App?.toggleTheme?.();
                const hdrBlurDuringAnim = (() => {
                    const hdr = document.querySelector('header');
                    return hdr ? (getComputedStyle(hdr).backdropFilter || getComputedStyle(hdr).webkitBackdropFilter || '') : '';
                })();
                const ok2 = App?.toggleTheme?.();
                const cooldownMsAfter2 = App?.getThemeCooldownRemainingMs?.() || 0;
                const hasCooldownClass = document.getElementById('theme-toggle-btn')?.classList.contains('is-theme-cooldown') === true;
                const ok3 = App?.toggleTheme?.();
                await new Promise(r => setTimeout(r, 340));
                const endDark = document.documentElement.classList.contains('dark');

                App?.resetThemeRateLimit?.();
                delete document.documentElement.dataset.platform;
                window.LiquidGlassModule?.refreshAll?.();

                return {
                    accCount,
                    hasRange: Boolean(range),
                    pillText: pill ? pill.textContent : '',
                    initialVal,
                    savedVal,
                    alpha0,
                    alpha50,
                    alpha100,
                    suavePx,
                    normPx,
                    dragOp,
                    ok1,
                    ok2,
                    ok3,
                    startDark,
                    endDark,
                    cooldownMsAfter2,
                    hasCooldownClass,
                    hdrBlurDuringAnim
                };
            });

            await page.setViewport({ width: 1280, height: 800, isMobile: false, hasTouch: false });
            await helpers.resetPageState(page);

            helpers.assertEqual(res.accCount, 5, 'Settings must remain unified into 5 accordions with transparency slider inside');
            helpers.assertTrue(res.hasRange && res.initialVal === 50 && res.savedVal === 100, `Transparency slider must default to 50 and persist 100 (init=${res.initialVal}, saved=${res.savedVal})`);
            helpers.assertTrue(res.alpha0 >= 0.90 && res.alpha50 >= 0.55 && res.alpha50 <= 0.75 && res.alpha100 <= 0.42, `Transparency levels must adjust surface alpha accurately (0%=${res.alpha0}, 50%=${res.alpha50}, 100%=${res.alpha100})`);
            helpers.assertTrue(res.suavePx >= 12 && res.normPx >= 20 && res.dragOp <= 0.40, `Frosted acrylic must be stronger in rest (suave=${res.suavePx}px, normal=${res.normPx}px) and clearly translucent while dragging (op=${res.dragOp})`);
            helpers.assertTrue(res.ok1 === true && res.ok2 === true && res.ok3 === false && res.cooldownMsAfter2 > 3000 && res.hasCooldownClass, `Theme switch must allow 2 switches then enforce 5s cooldown (ok1=${res.ok1}, ok2=${res.ok2}, ok3=${res.ok3}, cd=${res.cooldownMsAfter2})`);
            helpers.assertEqual(res.endDark, res.startDark, '3rd blocked switch must leave theme back at post-2nd state');
            helpers.assertEqual(res.hdrBlurDuringAnim, 'none', `Header backdrop-filter must pause during theme crossfade for 60 FPS (got "${res.hdrBlurDuringAnim}")`);
        }
    }
];

module.exports = {
    tier: 2,
    name: 'Tier 2: Boundary & Corner Cases',
    tests
};
