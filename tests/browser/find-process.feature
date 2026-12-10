Feature: Find and inspect a scoped process
  As a person looking for a particular program, I want to find and inspect it
  using a keyboard at regular width or touch at compact width.
  Requirements: stories 002, 005 and 014 in requirements/index.md.

  Scenario: Filter and inspect with a keyboard at regular width
    Given I have unlocked Processes at regular width
    When I search using a case-insensitive part of a name or a PID prefix
    Then only the matching rows are shown
    When I choose the match with the keyboard
    Then its inspector shows the selected process facts beside the list

  Scenario: Navigate the compact views by touch
    Given I have unlocked Processes in a compact window
    When I tap a row
    Then its inspector replaces the list
    When I go back to the list and open This Machine from navigation
    Then I see the host facts
    And I can return to the process list
