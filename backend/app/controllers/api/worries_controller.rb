module Api
  class WorriesController < ApplicationController
    before_action :set_worry, only: [ :update, :destroy ]

    def index
      worries = current_user.worries.ordered_for_period
      worries = worries.where(status: params[:status]) if params[:status].present?
      render json: { worries: worries.map { |worry| serialize_worry(worry) } }
    end

    def create
      worry = current_user.worries.new(worry_params)
      if worry.save
        render json: { worry: serialize_worry(worry) }, status: :created
      else
        render json: { errors: worry.errors.full_messages }, status: :unprocessable_entity
      end
    end

    def update
      if @worry.update(worry_update_params)
        render json: { worry: serialize_worry(@worry) }
      else
        render json: { errors: @worry.errors.full_messages }, status: :unprocessable_entity
      end
    end

    def destroy
      @worry.destroy!
      head :no_content
    end

    private

    def set_worry
      @worry = current_user.worries.find(params[:id])
    rescue ActiveRecord::RecordNotFound
      render json: { errors: [ "Worry not found" ] }, status: :not_found
    end

    def worry_params
      params.require(:worry).permit(:content, :category)
    end

    def worry_update_params
      params.require(:worry).permit(:content, :status, :category)
    end

    def serialize_worry(worry)
      worry.as_json(only: [ :id, :content, :status, :category, :completed_at, :created_at, :updated_at ])
    end
  end
end
