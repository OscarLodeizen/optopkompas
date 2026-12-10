# Group 10 EPA221B. Expected outcomes are our own reading of the article text, drafted with
# an AI coding tool (Claude) and not reviewed by a lawyer: unverified (AGENTS.md rule 4).
# Run: see ../../../../../README.md ("Run the scenarios").
Feature: Sloopmelding, Besluit bouwwerken leefomgeving artikel 7.10
  Demolition must be reported at least four weeks in advance when asbestos is removed or
  more than 10 m3 of demolition waste is expected (lid 1), unless an exception of lid 4
  applies. Lid 2 shortens the term to one week; lid 3 lets the bevoegd gezag deviate.

  Background:
    Given the calculation date is "2026-12-06"

  # --- Lid 1: the two grounds ---

  Scenario: No asbestos and exactly 10 m3 of waste needs no notification
    Given the following parameters:
      | asbest_wordt_verwijderd                    | false |
      | sloopafval_m3                              | 10    |
      | uitzondering_vierde_lid_van_toepassing     | false |
      | verkorte_termijn_tweede_lid_van_toepassing | false |
    When I evaluate "sloopmelding_vereist" of "besluit_bouwwerken_leefomgeving"
    Then the execution succeeds
    Then output "sloopmelding_vereist" is false

  Scenario: Just over 10 m3 of waste needs a notification
    Given the following parameters:
      | asbest_wordt_verwijderd                    | false |
      | sloopafval_m3                              | 10.01 |
      | uitzondering_vierde_lid_van_toepassing     | false |
      | verkorte_termijn_tweede_lid_van_toepassing | false |
    When I evaluate "sloopmelding_vereist" of "besluit_bouwwerken_leefomgeving"
    Then output "sloopmelding_vereist" is true

  Scenario: Removing asbestos needs a notification whatever the amount of waste
    Given the following parameters:
      | asbest_wordt_verwijderd                    | true  |
      | sloopafval_m3                              | 0     |
      | uitzondering_vierde_lid_van_toepassing     | false |
      | verkorte_termijn_tweede_lid_van_toepassing | false |
    When I evaluate "sloopmelding_vereist" of "besluit_bouwwerken_leefomgeving"
    Then output "sloopmelding_vereist" is true
    When I evaluate "minimale_meldtermijn_weken" of "besluit_bouwwerken_leefomgeving"
    Then output "minimale_meldtermijn_weken" equals 4

  # --- Unknown stays unknown (AGENTS.md rule 1) ---

  Scenario: Asbestos not stated and waste under the limit gives unknown, naming asbestos
    Given the following parameters:
      | sloopafval_m3                              | 10    |
      | uitzondering_vierde_lid_van_toepassing     | false |
      | verkorte_termijn_tweede_lid_van_toepassing | false |
    When I evaluate "sloopmelding_vereist" of "besluit_bouwwerken_leefomgeving"
    Then output "sloopmelding_vereist" is unknown for lack of "asbest_wordt_verwijderd"

  Scenario: Asbestos not stated but waste over the limit is already enough
    Given the following parameters:
      | sloopafval_m3                              | 11    |
      | uitzondering_vierde_lid_van_toepassing     | false |
      | verkorte_termijn_tweede_lid_van_toepassing | false |
    When I evaluate "sloopmelding_vereist" of "besluit_bouwwerken_leefomgeving"
    Then output "sloopmelding_vereist" is true

  Scenario: Waste not stated and no asbestos gives unknown, naming the waste
    Given the following parameters:
      | asbest_wordt_verwijderd                    | false |
      | uitzondering_vierde_lid_van_toepassing     | false |
      | verkorte_termijn_tweede_lid_van_toepassing | false |
    When I evaluate "sloopmelding_vereist" of "besluit_bouwwerken_leefomgeving"
    Then output "sloopmelding_vereist" is unknown for lack of "sloopafval_m3"

  Scenario: Asbestos but the lid 4 exceptions not stated gives unknown, not "required"
    Given the following parameters:
      | asbest_wordt_verwijderd | true |
      | sloopafval_m3           | 0    |
    When I evaluate "sloopmelding_vereist" of "besluit_bouwwerken_leefomgeving"
    Then output "sloopmelding_vereist" is unknown for lack of "uitzondering_vierde_lid_van_toepassing"

  # --- Lid 4 and lid 2 ---

  Scenario: A lid 4 exception takes the notification away
    Given the following parameters:
      | asbest_wordt_verwijderd                    | true  |
      | uitzondering_vierde_lid_van_toepassing     | true  |
      | verkorte_termijn_tweede_lid_van_toepassing | false |
    When I evaluate "sloopmelding_vereist" of "besluit_bouwwerken_leefomgeving"
    Then output "sloopmelding_vereist" is false

  Scenario: A lid 2 case shortens the term to one week
    Given the following parameters:
      | asbest_wordt_verwijderd                    | true  |
      | uitzondering_vierde_lid_van_toepassing     | false |
      | verkorte_termijn_tweede_lid_van_toepassing | true  |
    When I evaluate "minimale_meldtermijn_weken" of "besluit_bouwwerken_leefomgeving"
    Then output "minimale_meldtermijn_weken" equals 1

  # --- Lid 3: discretion of the bevoegd gezag, given as a finding, never computed ---

  Scenario: The bevoegd gezag deviates from the term
    Given the following parameters:
      | asbest_wordt_verwijderd                    | true  |
      | uitzondering_vierde_lid_van_toepassing     | false |
      | verkorte_termijn_tweede_lid_van_toepassing | false |
    Given the following findings:
      | bevoegd_gezag_wijkt_af_van_termijn | true |
      | afwijkende_meldtermijn_weken       | 2    |
    When I evaluate "minimale_meldtermijn_weken" of "besluit_bouwwerken_leefomgeving"
    Then output "minimale_meldtermijn_weken" equals 2

  Scenario: Without a finding of the bevoegd gezag the statutory term stands
    Given the following parameters:
      | asbest_wordt_verwijderd                    | true  |
      | uitzondering_vierde_lid_van_toepassing     | false |
      | verkorte_termijn_tweede_lid_van_toepassing | false |
    When I evaluate "minimale_meldtermijn_weken" of "besluit_bouwwerken_leefomgeving"
    Then output "minimale_meldtermijn_weken" equals 4
