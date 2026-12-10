Feature: See the selected host's readings
  As a person using a scoped host, I want to see program and machine readings
  so I can understand the load without exposing host capabilities to agents.
  Requirements: stories 001, 011, 013 and 015 in requirements/index.md.

  Scenario: Host readings require the application access code
    Given I have not unlocked Processes
    When I submit an incorrect application access code
    Then no process or machine measurement is shown
    When I submit the valid application access code
    Then the scoped process list is shown
    And This Machine shows the provider's host facts

  Scenario: A first reading can be retried and a later failure preserves the last good reading
    Given the provider is unavailable when I unlock Processes
    Then I see a reading error and retry action
    When the provider returns and I retry
    Then the process list is shown
    When the provider fails on a subsequent refresh
    Then I still see the process list and the stale-reading message
    When the next refresh succeeds with a changed snapshot
    Then I see the changed snapshot without the stale-reading message
