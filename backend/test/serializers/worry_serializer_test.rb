require "test_helper"

class WorrySerializerTest < ActiveSupport::TestCase
  setup do
    @user = User.create!(
      name: "Serializer User",
      email: "serializer_test@example.com",
      password: "password123"
    )
    @parent = @user.worries.create!(
      content: "Plan upcoming move",
      notes: "Start packing non-essentials",
      scheduled_for: Date.new(2026, 12, 22),
      initial_intensity: 8,
      review_intensity: 4
    )
    @done_child = @user.worries.create!(
      content: "Order boxes",
      parent: @parent,
      status: "completed",
      resolution_type: "faded"
    )
    @pending_child = @user.worries.create!(
      content: "Confirm movers",
      parent: @parent,
      scheduled_for: Date.new(2026, 12, 23)
    )
  end

  test "serializes worry attributes, parent summary, and sub_worry_counts" do
    result = WorrySerializer.call(@parent.reload)

    assert_equal @parent.id, result[:id]
    assert_equal "Plan upcoming move", result[:content]
    assert_equal "2026-12-22", result[:scheduled_for]
    assert_equal 8, result[:initial_intensity]
    assert_equal 4, result[:review_intensity]
    assert_nil result[:resolution_type]
    assert_nil result[:parent]
    assert_equal({ total: 2, completed: 1, pending: 1 }, result[:sub_worry_counts])
    assert_not result.key?(:sub_worries)
  end

  test "includes sub_worries and parent summaries when include_sub_worries is true" do
    result = WorrySerializer.call(@parent.reload, include_sub_worries: true)

    assert_equal 2, result[:sub_worries].length
    pending_payload = result[:sub_worries].find { |sw| sw[:id] == @pending_child.id }
    faded_payload = result[:sub_worries].find { |sw| sw[:id] == @done_child.id }
    assert_equal @parent.id, pending_payload[:parent][:id]
    assert_equal "Plan upcoming move", pending_payload[:parent][:content]
    assert_equal "2026-12-23", pending_payload[:scheduled_for]
    assert_equal "faded", faded_payload[:resolution_type]
  end

  test "collection serializes multiple worries without sub_worries array" do
    items = WorrySerializer.collection([ @parent.reload, @done_child.reload ])

    assert_equal 2, items.length
    assert_nil items[0][:sub_worries]
    assert_equal @parent.id, items[1][:parent][:id]
  end
end
