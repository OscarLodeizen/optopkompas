/* @ts-self-types="./regelrecht_engine.d.ts" */

/**
 * WASM-compatible law execution engine with cross-law resolution.
 *
 * Backed by `LawExecutionService`, providing automatic resolution of
 * cross-law references and data source support in the browser.
 */
export class WasmEngine {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmEngineFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wasmengine_free(ptr, 0);
    }
    /**
     * Remove all registered data sources.
     */
    clearDataSources() {
        wasm.wasmengine_clearDataSources(this.__wbg_ptr);
    }
    /**
     * Execute a law output with automatic cross-law resolution.
     *
     * All referenced laws must be loaded via `loadLaw()` first.
     * Data sources registered via `registerDataSource()` are queried
     * to resolve inputs before falling back to cross-law resolution.
     *
     * # Arguments
     * * `law_id` - ID of the loaded law
     * * `output_name` - Name of the output to calculate
     * * `parameters` - JavaScript object with input parameters
     * * `calculation_date` - Date string (YYYY-MM-DD) for which to calculate
     *
     * # Returns
     * * `Ok(JsValue)` - JavaScript object with `outputs`, `resolved_inputs`, etc.
     * * `Err(JsValue)` - Error message if execution fails
     * @param {string} law_id
     * @param {string} output_name
     * @param {any} parameters
     * @param {string} calculation_date
     * @returns {any}
     */
    execute(law_id, output_name, parameters, calculation_date) {
        const ptr0 = passStringToWasm0(law_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(output_name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passStringToWasm0(calculation_date, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len2 = WASM_VECTOR_LEN;
        const ret = wasm.wasmengine_execute(this.__wbg_ptr, ptr0, len0, ptr1, len1, parameters, ptr2, len2);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Execute multiple specific outputs from a law (privacy-by-design).
     *
     * Callers must explicitly list which outputs they need. The engine evaluates
     * each producing article once and returns only the requested outputs.
     *
     * # Arguments
     * * `law_id` - ID of the loaded law
     * * `output_names` - JavaScript array of output name strings
     * * `parameters` - JavaScript object with input parameters
     * * `calculation_date` - Date string (YYYY-MM-DD)
     * @param {string} law_id
     * @param {any} output_names
     * @param {any} parameters
     * @param {string} calculation_date
     * @returns {any}
     */
    executeMultiple(law_id, output_names, parameters, calculation_date) {
        const ptr0 = passStringToWasm0(law_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(calculation_date, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmengine_executeMultiple(this.__wbg_ptr, ptr0, len0, output_names, parameters, ptr1, len1);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Execute multiple specific outputs with tracing enabled.
     * @param {string} law_id
     * @param {any} output_names
     * @param {any} parameters
     * @param {string} calculation_date
     * @returns {any}
     */
    executeMultipleWithTrace(law_id, output_names, parameters, calculation_date) {
        const ptr0 = passStringToWasm0(law_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(calculation_date, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmengine_executeMultipleWithTrace(this.__wbg_ptr, ptr0, len0, output_names, parameters, ptr1, len1);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Execute one step of a decision's lifecycle (RFC-007, RFC-008).
     *
     * Where `execute()` computes an article and stops, this walks the
     * AWB-defined procedure the article's `produces` puts it in: it fires the
     * hooks belonging to each stage, and stops at the first stage whose inputs
     * it does not have. A law that is in no procedure simply computes and
     * completes, so this is safe to call for anything.
     *
     * The engine keeps no state. `state` is null on the first call and
     * afterwards whatever the previous call returned; the caller persists it
     * between the moments of the lifecycle, which can be days apart (a besluit
     * is taken, a bekendmaking follows later). That division is the point of
     * RFC-008: the engine stays a pure function per stage, the orchestration
     * layer owns the decision record.
     *
     * # Returns
     * * `Ok(JsValue)` — `{complete, outputs, state?, pending_inputs?, current_stage?}`
     * * `Err(JsValue)` — error message if execution fails
     * @param {string} law_id
     * @param {string} output_name
     * @param {any} state
     * @param {any} parameters
     * @param {string} calculation_date
     * @returns {any}
     */
    executeStage(law_id, output_name, state, parameters, calculation_date) {
        const ptr0 = passStringToWasm0(law_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(output_name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passStringToWasm0(calculation_date, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len2 = WASM_VECTOR_LEN;
        const ret = wasm.wasmengine_executeStage(this.__wbg_ptr, ptr0, len0, ptr1, len1, state, parameters, ptr2, len2);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Execute a law output with tracing enabled.
     *
     * Same as `execute()` but includes a full execution trace tree in the
     * result. The trace captures every resolution step, cross-law call, and
     * operation performed during evaluation.
     *
     * # Returns
     * * `Ok(JsValue)` - JavaScript object with `outputs`, `trace` (tree), `trace_text` (box-drawing)
     * * `Err(JsValue)` - Error message if execution fails (may include partial trace)
     * @param {string} law_id
     * @param {string} output_name
     * @param {any} parameters
     * @param {string} calculation_date
     * @returns {any}
     */
    executeWithTrace(law_id, output_name, parameters, calculation_date) {
        const ptr0 = passStringToWasm0(law_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(output_name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passStringToWasm0(calculation_date, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len2 = WASM_VECTOR_LEN;
        const ret = wasm.wasmengine_executeWithTrace(this.__wbg_ptr, ptr0, len0, ptr1, len1, parameters, ptr2, len2);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Get metadata about a loaded law.
     * @param {string} law_id
     * @returns {any}
     */
    getLawInfo(law_id) {
        const ptr0 = passStringToWasm0(law_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmengine_getLawInfo(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Check if a law is loaded.
     * @param {string} law_id
     * @returns {boolean}
     */
    hasLaw(law_id) {
        const ptr0 = passStringToWasm0(law_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmengine_hasLaw(this.__wbg_ptr, ptr0, len0);
        return ret !== 0;
    }
    /**
     * Get the number of loaded laws.
     * @returns {number}
     */
    lawCount() {
        const ret = wasm.wasmengine_lawCount(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * List all loaded law IDs (sorted alphabetically).
     * @returns {string[]}
     */
    listLaws() {
        const ret = wasm.wasmengine_listLaws(this.__wbg_ptr);
        var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Load a law from a YAML string.
     *
     * If a law with the same ID and valid_from is already loaded, it will be replaced.
     * Multiple versions (same ID, different valid_from) can coexist.
     *
     * # Arguments
     * * `yaml` - YAML string containing the law definition (max 1 MB)
     *
     * # Returns
     * * `Ok(String)` - The law ID
     * * `Err(JsValue)` - Error message if parsing fails
     * @param {string} yaml
     * @returns {string}
     */
    loadLaw(yaml) {
        let deferred3_0;
        let deferred3_1;
        try {
            const ptr0 = passStringToWasm0(yaml, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm.wasmengine_loadLaw(this.__wbg_ptr, ptr0, len0);
            var ptr2 = ret[0];
            var len2 = ret[1];
            if (ret[3]) {
                ptr2 = 0; len2 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred3_0 = ptr2;
            deferred3_1 = len2;
            return getStringFromWasm0(ptr2, len2);
        } finally {
            wasm.__wbindgen_free(deferred3_0, deferred3_1, 1);
        }
    }
    /**
     * Load a law like `loadLaw`, and on failure say what is wrong in parts.
     *
     * # Arguments
     * * `yaml` - YAML string containing the law definition (max 1 MB)
     *
     * # Returns
     * * `Ok(String)` - The law ID
     * * `Err(JsValue)` - An object `{ error, diagnostics }`. `error` is the
     *   string `loadLaw` throws. `diagnostics` lists the problems one by one:
     *   `severity`, `kind`, and where the check knows them `law_id`,
     *   `article`, `place`, `position` and `rule`, each with its `message`.
     *   The records are factual; wording for an end user is the caller's.
     * @param {string} yaml
     * @returns {string}
     */
    loadLawWithDiagnostics(yaml) {
        let deferred3_0;
        let deferred3_1;
        try {
            const ptr0 = passStringToWasm0(yaml, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm.wasmengine_loadLawWithDiagnostics(this.__wbg_ptr, ptr0, len0);
            var ptr2 = ret[0];
            var len2 = ret[1];
            if (ret[3]) {
                ptr2 = 0; len2 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred3_0 = ptr2;
            deferred3_1 = len2;
            return getStringFromWasm0(ptr2, len2);
        } finally {
            wasm.__wbindgen_free(deferred3_0, deferred3_1, 1);
        }
    }
    /**
     * Create a new empty engine instance.
     */
    constructor() {
        const ret = wasm.wasmengine_new();
        this.__wbg_ptr = ret >>> 0;
        WasmEngineFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * Register a tabular data source from flat records.
     *
     * Data sources are queried during execution to resolve inputs before
     * falling back to cross-law resolution.
     *
     * # Arguments
     * * `name` - Data source name (e.g., "personal_data")
     * * `key_field` - Field name used as record key (e.g., "bsn")
     * * `records` - JavaScript array of objects, each representing a record
     *
     * A property that is `undefined` is dropped from the record (the fact is
     * unknown); a property that is `null` is kept (the register says there is
     * none). See RFC-036.
     *
     * # Example (JavaScript)
     * ```javascript
     * engine.registerDataSource('personal_data', 'bsn', [
     *     { bsn: '999993653', geboortedatum: '2000-01-01', land_verblijf: 'NEDERLAND' }
     * ]);
     * ```
     * @param {string} name
     * @param {string} key_field
     * @param {any} records
     */
    registerDataSource(name, key_field, records) {
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(key_field, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmengine_registerDataSource(this.__wbg_ptr, ptr0, len0, ptr1, len1, records);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Register a tabular data source that answers only for one law.
     *
     * The records carry the law's `source: {}` inputs by name, keyed by
     * `key_field` (typically `bsn` or `kvk_nummer`). Bound to `law_id`, the
     * source is consulted only while that law's inputs are resolved, so a raw
     * register column can never shadow a same-named cross-law input elsewhere.
     * `priority` orders sources for the same law (higher wins); omit it for
     * the default of 10. Citizen corrections go in as a second, higher-priority
     * source for the same law.
     *
     * A property that is `undefined` is dropped from the record (the fact is
     * unknown); a property that is `null` is kept (the register says there is
     * none: `partner_bsn: null` below is a person without a partner). See
     * RFC-036.
     *
     * # Example (JavaScript)
     * ```javascript
     * engine.registerDataSourceForLaw('wet_brp', 'RvIG', 'bsn', [
     *     { bsn: '999993653', geboortedatum: '2000-01-01', partner_bsn: null }
     * ]);
     * engine.registerDataSourceForLaw('wet_brp', 'claims', 'bsn', [
     *     { bsn: '999993653', geboortedatum: '1999-12-31' }
     * ], 100);
     * ```
     * @param {string} law_id
     * @param {string} name
     * @param {string} key_field
     * @param {any} records
     * @param {number | null} [priority]
     */
    registerDataSourceForLaw(law_id, name, key_field, records, priority) {
        const ptr0 = passStringToWasm0(law_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passStringToWasm0(key_field, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len2 = WASM_VECTOR_LEN;
        const ret = wasm.wasmengine_registerDataSourceForLaw(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, records, isLikeNone(priority) ? 0x100000001 : (priority) >> 0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Remove a data source by name (every law scope it was registered under).
     * @param {string} name
     * @returns {boolean}
     */
    removeDataSource(name) {
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmengine_removeDataSource(this.__wbg_ptr, ptr0, len0);
        return ret !== 0;
    }
    /**
     * Resolve a single TextQuoteSelector against a loaded law (RFC-005).
     *
     * The law must already be loaded via `loadLaw()`. The selector is
     * content-addressed; `validFrom` names the *version* the caller is
     * viewing (that version's own `valid_from` date), so the note is looked
     * up in the text on screen rather than in whichever loaded version is
     * newest. Omit it to resolve against the latest version.
     *
     * # Arguments
     * * `law_id` - ID of the loaded law
     * * `selector` - JS object: `{ exact, prefix?, suffix?, "regelrecht:hint"? }`
     * * `valid_from` - Optional `YYYY-MM-DD` of the viewed version
     *
     * # Returns
     * * `Ok(JsValue)` - `MatchResult`: `{ status, matches: [{ article_number,
     *   start, end, confidence, matched_text }], skip_reason? }`. `status`
     *   is `"found"`, `"orphaned"`, `"ambiguous"`, or `"skipped"` — the last
     *   means the fuzzy scan hit a resource bound (`config.rs`) and the law
     *   was not (fully) searched, so "not searched" is distinguishable from
     *   "not found"; `skip_reason` (`"quote_too_long"` or `"search_budget"`,
     *   present only then) names the bound, and `matches` carries any
     *   candidates found before the cut-off without a uniqueness claim.
     *   `start`/`end` are **`char` offsets** (Unicode scalar values), not
     *   UTF-16 code units: JS code slicing the article text must convert
     *   accordingly.
     * * `Err(JsValue)` - Error if the law is not loaded, no version matches
     *   `valid_from`, or the selector/date is invalid
     * @param {string} law_id
     * @param {any} selector
     * @param {string | null} [valid_from]
     * @returns {any}
     */
    resolveNote(law_id, selector, valid_from) {
        const ptr0 = passStringToWasm0(law_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        var ptr1 = isLikeNone(valid_from) ? 0 : passStringToWasm0(valid_from, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmengine_resolveNote(this.__wbg_ptr, ptr0, len0, selector, ptr1, len1);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Resolve all notes in a note-sidecar YAML string against a loaded law.
     *
     * Parses an `annotations:` document (the format validated by
     * `just validate-annotations`) and resolves every note's selector.
     *
     * Notes whose `target.source` names a different law than `law_id` are
     * skipped (a sidecar may legitimately carry notes for several laws). A
     * note with a missing or unparseable selector is **not** silently
     * dropped: it appears in the result with an `error` string and a `null`
     * `match`, so the caller can distinguish "no notes" from "notes that
     * failed to parse".
     *
     * # Arguments
     * * `law_id` - ID of the loaded law to resolve against
     * * `annotations_yaml` - Contents of an `annotations.yaml` sidecar file
     * * `valid_from` - Optional `YYYY-MM-DD` of the viewed version (see
     *   `resolveNote`); omit for the latest version
     *
     * # Returns
     * * `Ok(JsValue)` - Array of `{ note, match, error }` objects. `match` is
     *   the `MatchResult` (or `null` on error); `error` is `null` on success
     *   or a message string. Match `start`/`end` are **`char` offsets**, not
     *   UTF-16 code units.
     * * `Err(JsValue)` - Error if the law is not loaded, no version matches
     *   `valid_from`, or the YAML/date is invalid
     * @param {string} law_id
     * @param {string} annotations_yaml
     * @param {string | null} [valid_from]
     * @returns {any}
     */
    resolveNotes(law_id, annotations_yaml, valid_from) {
        const ptr0 = passStringToWasm0(law_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(annotations_yaml, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        var ptr2 = isLikeNone(valid_from) ? 0 : passStringToWasm0(valid_from, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len2 = WASM_VECTOR_LEN;
        const ret = wasm.wasmengine_resolveNotes(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Remove a loaded law from the engine.
     *
     * # Returns
     * * `true` if the law was removed, `false` if it wasn't loaded
     * @param {string} law_id
     * @returns {boolean}
     */
    unloadLaw(law_id) {
        const ptr0 = passStringToWasm0(law_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmengine_unloadLaw(this.__wbg_ptr, ptr0, len0);
        return ret !== 0;
    }
    /**
     * Get the engine version.
     * @returns {string}
     */
    version() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.wasmengine_version(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
}
if (Symbol.dispose) WasmEngine.prototype[Symbol.dispose] = WasmEngine.prototype.free;

function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg_Error_83742b46f01ce22d: function(arg0, arg1) {
            const ret = Error(getStringFromWasm0(arg0, arg1));
            return ret;
        },
        __wbg_Number_a5a435bd7bbec835: function(arg0) {
            const ret = Number(arg0);
            return ret;
        },
        __wbg_String_8564e559799eccda: function(arg0, arg1) {
            const ret = String(arg1);
            const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32(arg0 + 4 * 1, len1, true);
            getDataViewMemory0().setInt32(arg0 + 4 * 0, ptr1, true);
        },
        __wbg___wbindgen_bigint_get_as_i64_447a76b5c6ef7bda: function(arg0, arg1) {
            const v = arg1;
            const ret = typeof(v) === 'bigint' ? v : undefined;
            getDataViewMemory0().setBigInt64(arg0 + 8 * 1, isLikeNone(ret) ? BigInt(0) : ret, true);
            getDataViewMemory0().setInt32(arg0 + 4 * 0, !isLikeNone(ret), true);
        },
        __wbg___wbindgen_boolean_get_c0f3f60bac5a78d1: function(arg0) {
            const v = arg0;
            const ret = typeof(v) === 'boolean' ? v : undefined;
            return isLikeNone(ret) ? 0xFFFFFF : ret ? 1 : 0;
        },
        __wbg___wbindgen_debug_string_5398f5bb970e0daa: function(arg0, arg1) {
            const ret = debugString(arg1);
            const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32(arg0 + 4 * 1, len1, true);
            getDataViewMemory0().setInt32(arg0 + 4 * 0, ptr1, true);
        },
        __wbg___wbindgen_in_41dbb8413020e076: function(arg0, arg1) {
            const ret = arg0 in arg1;
            return ret;
        },
        __wbg___wbindgen_is_bigint_e2141d4f045b7eda: function(arg0) {
            const ret = typeof(arg0) === 'bigint';
            return ret;
        },
        __wbg___wbindgen_is_function_3c846841762788c1: function(arg0) {
            const ret = typeof(arg0) === 'function';
            return ret;
        },
        __wbg___wbindgen_is_null_0b605fc6b167c56f: function(arg0) {
            const ret = arg0 === null;
            return ret;
        },
        __wbg___wbindgen_is_object_781bc9f159099513: function(arg0) {
            const val = arg0;
            const ret = typeof(val) === 'object' && val !== null;
            return ret;
        },
        __wbg___wbindgen_is_string_7ef6b97b02428fae: function(arg0) {
            const ret = typeof(arg0) === 'string';
            return ret;
        },
        __wbg___wbindgen_is_undefined_52709e72fb9f179c: function(arg0) {
            const ret = arg0 === undefined;
            return ret;
        },
        __wbg___wbindgen_jsval_eq_ee31bfad3e536463: function(arg0, arg1) {
            const ret = arg0 === arg1;
            return ret;
        },
        __wbg___wbindgen_jsval_loose_eq_5bcc3bed3c69e72b: function(arg0, arg1) {
            const ret = arg0 == arg1;
            return ret;
        },
        __wbg___wbindgen_number_get_34bb9d9dcfa21373: function(arg0, arg1) {
            const obj = arg1;
            const ret = typeof(obj) === 'number' ? obj : undefined;
            getDataViewMemory0().setFloat64(arg0 + 8 * 1, isLikeNone(ret) ? 0 : ret, true);
            getDataViewMemory0().setInt32(arg0 + 4 * 0, !isLikeNone(ret), true);
        },
        __wbg___wbindgen_string_get_395e606bd0ee4427: function(arg0, arg1) {
            const obj = arg1;
            const ret = typeof(obj) === 'string' ? obj : undefined;
            var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            var len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32(arg0 + 4 * 1, len1, true);
            getDataViewMemory0().setInt32(arg0 + 4 * 0, ptr1, true);
        },
        __wbg___wbindgen_throw_6ddd609b62940d55: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbg_call_e133b57c9155d22c: function() { return handleError(function (arg0, arg1) {
            const ret = arg0.call(arg1);
            return ret;
        }, arguments); },
        __wbg_done_08ce71ee07e3bd17: function(arg0) {
            const ret = arg0.done;
            return ret;
        },
        __wbg_entries_e8a20ff8c9757101: function(arg0) {
            const ret = Object.entries(arg0);
            return ret;
        },
        __wbg_from_4bdf88943703fd48: function(arg0) {
            const ret = Array.from(arg0);
            return ret;
        },
        __wbg_get_326e41e095fb2575: function() { return handleError(function (arg0, arg1) {
            const ret = Reflect.get(arg0, arg1);
            return ret;
        }, arguments); },
        __wbg_get_a8ee5c45dabc1b3b: function(arg0, arg1) {
            const ret = arg0[arg1 >>> 0];
            return ret;
        },
        __wbg_get_unchecked_329cfe50afab7352: function(arg0, arg1) {
            const ret = arg0[arg1 >>> 0];
            return ret;
        },
        __wbg_get_with_ref_key_6412cf3094599694: function(arg0, arg1) {
            const ret = arg0[arg1];
            return ret;
        },
        __wbg_instanceof_ArrayBuffer_101e2bf31071a9f6: function(arg0) {
            let result;
            try {
                result = arg0 instanceof ArrayBuffer;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_Map_f194b366846aca0c: function(arg0) {
            let result;
            try {
                result = arg0 instanceof Map;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_Uint8Array_740438561a5b956d: function(arg0) {
            let result;
            try {
                result = arg0 instanceof Uint8Array;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_isArray_33b91feb269ff46e: function(arg0) {
            const ret = Array.isArray(arg0);
            return ret;
        },
        __wbg_isSafeInteger_ecd6a7f9c3e053cd: function(arg0) {
            const ret = Number.isSafeInteger(arg0);
            return ret;
        },
        __wbg_iterator_d8f549ec8fb061b1: function() {
            const ret = Symbol.iterator;
            return ret;
        },
        __wbg_length_b3416cf66a5452c8: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbg_length_ea16607d7b61445b: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbg_new_49d5571bd3f0c4d4: function() {
            const ret = new Map();
            return ret;
        },
        __wbg_new_5f486cdf45a04d78: function(arg0) {
            const ret = new Uint8Array(arg0);
            return ret;
        },
        __wbg_new_a70fbab9066b301f: function() {
            const ret = new Array();
            return ret;
        },
        __wbg_new_ab79df5bd7c26067: function() {
            const ret = new Object();
            return ret;
        },
        __wbg_next_11b99ee6237339e3: function() { return handleError(function (arg0) {
            const ret = arg0.next();
            return ret;
        }, arguments); },
        __wbg_next_e01a967809d1aa68: function(arg0) {
            const ret = arg0.next;
            return ret;
        },
        __wbg_prototypesetcall_d62e5099504357e6: function(arg0, arg1, arg2) {
            Uint8Array.prototype.set.call(getArrayU8FromWasm0(arg0, arg1), arg2);
        },
        __wbg_push_e87b0e732085a946: function(arg0, arg1) {
            const ret = arg0.push(arg1);
            return ret;
        },
        __wbg_set_282384002438957f: function(arg0, arg1, arg2) {
            arg0[arg1 >>> 0] = arg2;
        },
        __wbg_set_6be42768c690e380: function(arg0, arg1, arg2) {
            arg0[arg1] = arg2;
        },
        __wbg_set_7eaa4f96924fd6b3: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = Reflect.set(arg0, arg1, arg2);
            return ret;
        }, arguments); },
        __wbg_set_bf7251625df30a02: function(arg0, arg1, arg2) {
            const ret = arg0.set(arg1, arg2);
            return ret;
        },
        __wbg_value_21fc78aab0322612: function(arg0) {
            const ret = arg0.value;
            return ret;
        },
        __wbindgen_cast_0000000000000001: function(arg0) {
            // Cast intrinsic for `F64 -> Externref`.
            const ret = arg0;
            return ret;
        },
        __wbindgen_cast_0000000000000002: function(arg0) {
            // Cast intrinsic for `I64 -> Externref`.
            const ret = arg0;
            return ret;
        },
        __wbindgen_cast_0000000000000003: function(arg0, arg1) {
            // Cast intrinsic for `Ref(String) -> Externref`.
            const ret = getStringFromWasm0(arg0, arg1);
            return ret;
        },
        __wbindgen_cast_0000000000000004: function(arg0) {
            // Cast intrinsic for `U64 -> Externref`.
            const ret = BigInt.asUintN(64, arg0);
            return ret;
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            const offset = table.grow(4);
            table.set(0, undefined);
            table.set(offset + 0, undefined);
            table.set(offset + 1, null);
            table.set(offset + 2, true);
            table.set(offset + 3, false);
        },
    };
    return {
        __proto__: null,
        "./regelrecht_engine_bg.js": import0,
    };
}

const WasmEngineFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wasmengine_free(ptr >>> 0, 1));

function addToExternrefTable0(obj) {
    const idx = wasm.__externref_table_alloc();
    wasm.__wbindgen_externrefs.set(idx, obj);
    return idx;
}

function debugString(val) {
    // primitive types
    const type = typeof val;
    if (type == 'number' || type == 'boolean' || val == null) {
        return  `${val}`;
    }
    if (type == 'string') {
        return `"${val}"`;
    }
    if (type == 'symbol') {
        const description = val.description;
        if (description == null) {
            return 'Symbol';
        } else {
            return `Symbol(${description})`;
        }
    }
    if (type == 'function') {
        const name = val.name;
        if (typeof name == 'string' && name.length > 0) {
            return `Function(${name})`;
        } else {
            return 'Function';
        }
    }
    // objects
    if (Array.isArray(val)) {
        const length = val.length;
        let debug = '[';
        if (length > 0) {
            debug += debugString(val[0]);
        }
        for(let i = 1; i < length; i++) {
            debug += ', ' + debugString(val[i]);
        }
        debug += ']';
        return debug;
    }
    // Test for built-in
    const builtInMatches = /\[object ([^\]]+)\]/.exec(toString.call(val));
    let className;
    if (builtInMatches && builtInMatches.length > 1) {
        className = builtInMatches[1];
    } else {
        // Failed to match the standard '[object ClassName]'
        return toString.call(val);
    }
    if (className == 'Object') {
        // we're a user defined class or Object
        // JSON.stringify avoids problems with cycles, and is generally much
        // easier than looping through ownProperties of `val`.
        try {
            return 'Object(' + JSON.stringify(val) + ')';
        } catch (_) {
            return 'Object';
        }
    }
    // errors
    if (val instanceof Error) {
        return `${val.name}: ${val.message}\n${val.stack}`;
    }
    // TODO we could test for more things here, like `Set`s and `Map`s.
    return className;
}

function getArrayJsValueFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    const mem = getDataViewMemory0();
    const result = [];
    for (let i = ptr; i < ptr + 4 * len; i += 4) {
        result.push(wasm.__wbindgen_externrefs.get(mem.getUint32(i, true)));
    }
    wasm.__externref_drop_slice(ptr, len);
    return result;
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

let cachedDataViewMemory0 = null;
function getDataViewMemory0() {
    if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || (cachedDataViewMemory0.buffer.detached === undefined && cachedDataViewMemory0.buffer !== wasm.memory.buffer)) {
        cachedDataViewMemory0 = new DataView(wasm.memory.buffer);
    }
    return cachedDataViewMemory0;
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return decodeText(ptr, len);
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function handleError(f, args) {
    try {
        return f.apply(this, args);
    } catch (e) {
        const idx = addToExternrefTable0(e);
        wasm.__wbindgen_exn_store(idx);
    }
}

function isLikeNone(x) {
    return x === undefined || x === null;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function takeFromExternrefTable0(idx) {
    const value = wasm.__wbindgen_externrefs.get(idx);
    wasm.__externref_table_dealloc(idx);
    return value;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(ptr, len) {
    numBytesDecoded += len;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });
        cachedTextDecoder.decode();
        numBytesDecoded = len;
    }
    return cachedTextDecoder.decode(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasm;
function __wbg_finalize_init(instance, module) {
    wasm = instance.exports;
    wasmModule = module;
    cachedDataViewMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = module.ok && expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;


    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('regelrecht_engine_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };
