class WorrySerializer
  def self.call(worry, include_sub_worries: false)
    new(worry, include_sub_worries: include_sub_worries).as_json
  end

  def self.collection(worries)
    worries.map { |worry| call(worry) }
  end

  def initialize(worry, include_sub_worries: false)
    @worry = worry
    @include_sub_worries = include_sub_worries
  end

  def as_json
    sub_worries = @worry.sub_worries.to_a
    completed_subs = sub_worries.count { |sw| sw.status == "completed" }

    payload = {
      id: @worry.id,
      content: @worry.content,
      status: @worry.status,
      resolution_type: @worry.resolution_type,
      category: @worry.category,
      parent_id: @worry.parent_id,
      scheduled_for: @worry.scheduled_for&.iso8601,
      notes: @worry.notes,
      action_type: @worry.action_type,
      initial_intensity: @worry.initial_intensity,
      review_intensity: @worry.review_intensity,
      completed_at: @worry.completed_at,
      created_at: @worry.created_at,
      updated_at: @worry.updated_at,
      parent: parent_summary(@worry.parent),
      sub_worry_counts: {
        total: sub_worries.size,
        completed: completed_subs,
        pending: sub_worries.size - completed_subs
      }
    }

    if @include_sub_worries
      payload[:sub_worries] = self.class.collection(sub_worries)
    end

    payload
  end

  private

  def parent_summary(parent)
    return nil unless parent

    {
      id: parent.id,
      content: parent.content,
      status: parent.status
    }
  end
end
