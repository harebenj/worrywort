class WorryPeriodSessionSerializer
  def self.call(session)
    new(session).as_json
  end

  def self.collection(sessions)
    sessions.map { |session| call(session) }
  end

  def initialize(session)
    @session = session
  end

  def as_json
    {
      id: @session.id,
      session_date: @session.session_date.iso8601,
      duration_minutes: @session.duration_minutes,
      resolved_count: @session.resolved_count,
      faded_count: @session.faded_count,
      broken_down_count: @session.broken_down_count,
      grounding_activity: @session.grounding_activity,
      completed_at: @session.completed_at,
      created_at: @session.created_at,
      updated_at: @session.updated_at
    }
  end
end
